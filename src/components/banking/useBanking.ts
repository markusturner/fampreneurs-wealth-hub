import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useDfoDemo } from '@/lib/dfo-demo'
import { officeDemo } from '@/lib/office-demo'
import { useToast } from '@/hooks/use-toast'
import type { Database } from '@/integrations/supabase/types'
import { mergeFields, signedTransaction, type BankingAccount, type BankingTransaction, type BankingRecord } from '@/lib/banking'
import { invokeAuthenticatedFunction } from '@/lib/authenticated-function'
const ACCOUNT_COLUMNS = 'id,user_id,account_name,account_type,provider,balance,books,asset_class,owner_entity,last_sync,bank_balance_date,opening_balance,opening_balance_date,updated_at,metadata,manual_balance_override,manual_balance_amount,external_account_id,currency,status'
export function useBanking() {
  const { user, profile, loading: authLoading } = useAuth(); const demo = useDfoDemo(); const { toast } = useToast()
  const [accounts,setAccounts] = useState<BankingAccount[]>([])
  const [transactions,setTransactions] = useState<BankingTransaction[]>([])
  const [records,setRecords] = useState<BankingRecord[]>([])
  const [loading,setLoading] = useState(true); const [error,setError] = useState('')
  const [connections,setConnections] = useState<any[]>([])
  const readAll = async (table: 'account_transactions' | 'bank_statement_transactions' | 'dfo_records') => {
    const result: any[] = []; if (!user) return result
    for (let offset=0;; offset+=1000) { const {data,error} = await supabase.from(table).select('*').eq('user_id',user.id).order('id').range(offset,offset+999); if(error) throw error; result.push(...data); if(data.length<1000) break }
    return result
  }
  const refresh = useCallback(async () => {
    if (demo) { setError(''); setLoading(false); return }
    if (!user) {setAccounts([]);setTransactions([]);setRecords([]);setLoading(false);return}
    setError('')
    try {
      const [a,t,s,r] = await Promise.all([supabase.from('connected_accounts').select(ACCOUNT_COLUMNS).eq('user_id',user.id),readAll('account_transactions'),readAll('bank_statement_transactions'),readAll('dfo_records')])
      if (a.error) throw a.error
      const as = (a.data || []) as BankingAccount[]; setAccounts(as); setRecords(r)
      const all = [...t.map(x=>({...x,table:'account_transactions'})),...s.map(x=>({...x,table:'bank_statement_transactions'}))]
      setTransactions(all.filter(x=>!x.pending).map(x=> {
        const account = as.find(a=>a.id===x.account_id)
        return { id:x.id,table:x.table,account_id:x.account_id || null,date:x.transaction_date,description:x.description || '',amount:signedTransaction(Number(x.amount),x.transaction_type,x.description||'',!!x.sign_override),category:x.category || 'Uncategorized',books:x.books || account?.books || 'Personal',reviewed:!!x.reviewed,manual_category:!!x.manual_category,transfer:x.transaction_type==='transfer'||x.is_transfer===true,updated_at:x.updated_at,raw:x }
      }).sort((a,b)=>b.date.localeCompare(a.date)))
    } catch(e) { setError(e instanceof Error?e.message:'Could not load your banking records. Please try again.') }
    finally {setLoading(false)}
  },[user?.id,demo])
  const api = useCallback(async (body: Record<string, unknown>) => {
    if(demo) throw new Error('Switch to Live to connect services.')
    if(authLoading||!user)throw new Error('Wait for your sign-in to finish before connecting accounts.')
    const {data,error}=await invokeAuthenticatedFunction(supabase,user.id,'ai-chat',{mode:'banking',...body})
    if(error) { let detail=''; try {detail=(await (error as any).context.json()).error || ''}catch{}; throw new Error(detail || 'The connection could not finish. Please try again.') }
    if(data?.error) throw new Error(data.error)
    return data
  },[demo,authLoading,user?.id])
  const refreshConnections=useCallback(async()=>{if(demo||authLoading||!user)return;try{const d=await api({action:'status'});setConnections(d.connections||[])}catch(e){setConnections([])}},[api,demo,authLoading,user?.id])
  useEffect(()=>{void refresh();void refreshConnections();if(!user||demo)return;const channel=supabase.channel(`banking-${user.id}-${crypto.randomUUID()}`).on('postgres_changes',{event:'*',schema:'public',table:'connected_accounts',filter:`user_id=eq.${user.id}`},()=>void refresh()).on('postgres_changes',{event:'*',schema:'public',table:'dfo_records',filter:`user_id=eq.${user.id}`},()=>void refresh()).subscribe();return()=>{void supabase.removeChannel(channel)}},[refresh,refreshConnections,user?.id,demo])
  useEffect(()=>{if(demo||!connections.some(c=>c.connected))return;let cancel=false;void api({action:'sync'}).then(()=>{if(!cancel)void refresh()}).catch(e=>{if(!cancel)toast({title:'Bank update needs attention',description:e.message,variant:'destructive'})});return()=>{cancel=true}},[connections.map(c=>c.id).join(','),demo])
  const fail = (e: unknown) => toast({title:'Could not save',description:e instanceof Error?e.message:'Please try again.',variant:'destructive'})
  async function saveAccount(base: BankingAccount | null, patch: Database['public']['Tables']['connected_accounts']['Update']) {
    if(demo){toast({title:'Sample data is not saved',description:'Switch to Live to make changes.'});return false}
    if(!user)return false
    try {
      if(!base){const {error}=await supabase.from('connected_accounts').insert({...patch,user_id:user.id,provider:'manual',account_type:patch.account_type || 'bank'} as any);if(error)throw error}
      else {
        let version=base.updated_at; let changes: Database['public']['Tables']['connected_accounts']['Update']=patch
        for(let attempt=0;attempt<3;attempt++) {
          const {data,error}=await supabase.from('connected_accounts').update(changes).eq('user_id',user.id).eq('id',base.id).eq('updated_at',version).select(ACCOUNT_COLUMNS)
          if(error)throw error;if(data?.length)break
          const {data:latest,error:readError}=await supabase.from('connected_accounts').select(ACCOUNT_COLUMNS).eq('id',base.id).eq('user_id',user.id).single();if(readError)throw readError
          const merged=mergeFields(base,latest,patch);if(merged.conflicts.length)throw new Error(`Changed on another device: ${merged.conflicts.join(', ')}. Reload this record and try again.`)
          version=latest.updated_at; changes=Object.fromEntries(Object.keys(patch).map(k=>[k,merged.result[k]]));if(attempt===2)throw new Error('Another device is editing this record. Reload and try again.')
        }
      }
      await refresh();return true
    }catch(e){fail(e);return false}
  }
  async function saveRecord(kind:string,data:Record<string,any>,base?:BankingRecord) {
    if(demo){toast({title:'Sample data is not saved'});return false}if(!user)return false
    try {
      if(!base){const {error}=await supabase.from('dfo_records').insert({user_id:user.id,kind,data});if(error)throw error}
      else {
        const changes=Object.fromEntries(Object.entries(data).filter(([k,v])=>JSON.stringify(base.data[k])!==JSON.stringify(v)))
        let version=base.version, payload=data
        for(let i=0;i<3;i++){
          const {data:saved,error}=await supabase.from('dfo_records').update({data:payload}).eq('id',base.id).eq('user_id',user.id).eq('version',version).select('id');if(error)throw error;if(saved.length)break
          const {data:latest,error:er}=await supabase.from('dfo_records').select('*').eq('id',base.id).eq('user_id',user.id).single();if(er)throw er
          const merge=mergeFields(base.data,latest.data as Record<string,any>,changes);if(merge.conflicts.length)throw new Error(`Changed on another device: ${merge.conflicts.join(', ')}. Reload before saving.`);payload=merge.result;version=latest.version;if(i===2)throw new Error('Reload this record before saving.')
        }
      }
      await refresh();return true
    }catch(e){fail(e);return false}
  }
  async function updateTransaction(tx:BankingTransaction,patch:Database['public']['Tables']['account_transactions']['Update'] & Database['public']['Tables']['bank_statement_transactions']['Update']) {
    if(demo||!user)return
    const sharedPatch = { amount: patch.amount, transaction_type: patch.transaction_type, category: patch.category, reviewed: patch.reviewed, manual_category: patch.manual_category, books: patch.books, account_id: patch.account_id, sign_override: patch.amount !== undefined ? true : undefined }
    const query = tx.table === 'account_transactions'
      ? supabase.from('account_transactions').update(sharedPatch)
      : supabase.from('bank_statement_transactions').update({ ...sharedPatch, is_transfer: patch.is_transfer })
    const {data,error}=await query.eq('id',tx.id).eq('user_id',user.id).eq('updated_at',tx.updated_at).select('id')
    if(error)throw error;if(!data.length)throw new Error('This transaction changed on another device. Reload before editing.')
  }
  const sample = demo ? officeDemo() : null
  return {user,profile,accounts:sample?.accounts || accounts,transactions:sample?.transactions || transactions,records:sample?.records || records,loading:demo?false:loading,error:demo?'':error,demo,connections:demo?[]:connections,refresh,refreshConnections,api,saveAccount,saveRecord,updateTransaction,fail}
}
export type BankingStore = ReturnType<typeof useBanking>
