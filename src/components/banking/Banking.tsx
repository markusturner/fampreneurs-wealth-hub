import { useEffect, useState } from 'react'
import { Eye, EyeOff, Plus, RefreshCw, Landmark } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { BOOKS, SECTIONS, netWorth } from '@/lib/banking'
import { Choice } from './BankingFields'
import { useBanking, type BankingStore } from './useBanking'
import { BankingAccounts } from './BankingAccounts'
import { BankingTransactions, type TransactionFilter } from './BankingTransactions'
import { BankingReconciliation } from './BankingReconciliation'
import { BankingConnect } from './BankingConnect'
import { BankingImport } from './BankingImport'
import { BankingTutorial } from './BankingTutorial'
import tutorialVideo from '@/assets/videos/banking-tutorial.mp4.asset.json'
import tutorialPoster from '@/assets/videos/banking-tutorial.jpg.asset.json'
import tutorialCaptions from '@/assets/videos/banking-tutorial.vtt.asset.json'
type BankingProps = { store?: BankingStore; initialTab?: string; initialSection?: string; books?: string; money?: (n: number) => string }
export function Banking(props: BankingProps = {}) {
 return props.store ? <BankingView {...props} store={props.store} /> : <LocalBanking {...props} />
}
function LocalBanking(props: BankingProps) { const store = useBanking(); return <BankingView {...props} store={store} /> }
function BankingView({store, initialTab, initialSection, books: selectedBooks, money: sharedMoney}: BankingProps & {store: BankingStore}) {
 const key=`banking-view:${store.user?.id||'signed-out'}`
 const saved=()=>{try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}}
 const [tab,setTab]=useState(()=>initialTab||(['accounts','transactions','reconciliation'].includes(saved().tab)?saved().tab:'accounts')),[section,setSection]=useState(()=>initialSection|| (SECTIONS.includes(saved().section)?saved().section:SECTIONS[0])),[localBooks,setBooks]=useState(()=>[...BOOKS,'All books'].includes(saved().books)?saved().books:'All books'),[hidden,setHidden]=useState(()=>!!saved().hidden),[connect,setConnect]=useState(false),[upload,setUpload]=useState(false),[filter,setFilter]=useState<TransactionFilter>({account:'',month:'',from:'',to:''})
 const books = selectedBooks || localBooks
 useEffect(() => { if (initialTab) setTab(initialTab); if (initialSection) setSection(initialSection) }, [initialTab, initialSection])
 const remember=(change:Record<string,unknown>)=>{try{localStorage.setItem(key,JSON.stringify({...saved(),tab,section,books,hidden,...change}))}catch{}}
 const money=sharedMoney||((n:number)=>hidden?'••••':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(n||0))
 const total=netWorth(store.accounts.filter(a=>books==='All books'||a.books===books),store.records.filter(r=>books==='All books'||r.data.books===books))
 return <div className="space-y-5 min-w-0 max-w-full" data-banking="true"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><Landmark className="size-5 text-accent"/><h2 className="text-xl font-semibold">{tab === 'accounts' ? section : tab === 'transactions' ? 'Transactions' : 'Reconciliation'}</h2></div><div className="flex flex-wrap items-center gap-2">{!selectedBooks&&<Choice label="Books" value={books} options={['All books',...BOOKS]} className="w-36" onChange={v=>{setBooks(v);remember({books:v})}}/>}{!sharedMoney&&<Button variant="ghost" size="icon" title={hidden?'Show amounts':'Hide amounts'} aria-label={hidden?'Show amounts':'Hide amounts'} onClick={()=>{setHidden(v=>!v);remember({hidden:!hidden})}}>{hidden?<EyeOff/>:<Eye/>}</Button>}<Button variant="ghost" size="icon" title="Reload Banking" disabled={store.loading} onClick={()=>void store.refresh()}><RefreshCw/></Button><DropdownMenu><DropdownMenuTrigger asChild><Button variant="secondary" size="sm"><Plus/>New</Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={()=>setUpload(true)}>Upload a statement</DropdownMenuItem><DropdownMenuItem onClick={()=>setConnect(true)}>Connect bank or Stripe</DropdownMenuItem><DropdownMenuItem onClick={()=>{setTab('transactions');remember({tab:'transactions'})}}>Transaction or journal entry</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></div>
 <div className="border-y border-border py-3 flex flex-wrap justify-between gap-3"><span className="text-sm text-muted-foreground">{books} · Net worth</span><span className="font-semibold tabular-nums">{money(total)}</span></div>
 {store.error&&<div role="alert" className="flex flex-wrap items-center justify-between gap-2 border border-destructive p-3 rounded-md text-sm"><span>{store.error}</span><Button variant="outline" size="sm" onClick={()=>void store.refresh()}>Try again</Button></div>}
 <Tabs value={tab} onValueChange={v=>{setTab(v);remember({tab:v})}} className="min-w-0 space-y-5"><TabsList className="inline-flex h-auto max-w-full rounded-full border border-border bg-card p-1 shadow-sm [&_button]:rounded-full [&_button]:text-xs [&_button]:px-3"><TabsTrigger value="accounts">Accounts</TabsTrigger><TabsTrigger value="transactions">Transactions</TabsTrigger><TabsTrigger value="reconciliation">Reconciliation</TabsTrigger></TabsList>
 {store.loading?<p className="text-sm text-muted-foreground py-12 text-center">Loading your books...</p>:<><TabsContent value="accounts" className="space-y-4"><BankingTutorial videoSource={tutorialVideo.url} posterSource={tutorialPoster.url} captionsSource={tutorialCaptions.url}/><div aria-label="Account categories" className="flex flex-nowrap gap-1 overflow-x-auto rounded-full border border-border bg-card p-1 shadow-sm [scrollbar-width:none]">{SECTIONS.map(s=><Button key={s} variant={s===section?'secondary':'outline'} className="h-8 shrink-0 rounded-full border-0 whitespace-nowrap px-3 text-xs" onClick={()=>{setSection(s);remember({section:s})}}>{s}</Button>)}</div><BankingAccounts store={store} section={section} books={books} money={money} connect={()=>setConnect(true)} upload={()=>setUpload(true)}/></TabsContent><TabsContent value="transactions"><BankingTransactions store={store} books={books} money={money} filter={filter} setFilter={setFilter}/></TabsContent><TabsContent value="reconciliation"><BankingReconciliation store={store} books={books} money={money} openTransactions={(account,month)=>{setFilter({account,month,from:'',to:''});setTab('transactions');remember({tab:'transactions'})}}/></TabsContent></>}
 </Tabs><p className="text-xs text-muted-foreground border-t border-border pt-4">Automatic categories aren't CPA-reviewed. Not tax advice.</p><BankingConnect open={connect} onClose={()=>setConnect(false)} store={store}/><BankingImport open={upload} onClose={()=>setUpload(false)} store={store} money={money}/></div>
}
