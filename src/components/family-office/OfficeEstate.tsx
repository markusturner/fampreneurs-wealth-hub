import { PageTutorial } from '@/components/tutorials/PageTutorial'
import { OfficeAccess } from './OfficeAccess'
import { useEffect, useId, useState } from 'react'
import { useOffice } from './OfficeContext'
import { trustShare } from '@/lib/family-office'
import { estateAmounts, estatePeople } from '@/lib/family-estate'
import { Users, TrendingUp, Landmark, Settings2, ArrowUpRight, LockKeyhole } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
export function OfficeEstate(){
 const {store,family,money,hidden,open}=useOffice();const demo=store.demo
 const [name,setName]=useState(''),[position,setPosition]=useState(''),[notes,setNotes]=useState(''),[customize,setCustomize]=useState(false),[showDebt,setShowDebt]=useState(false),[saving,setSaving]=useState(false)
 const gradientId=useId().replace(/:/g,'')
 const details=store.records.find(r=>r.kind==='office-family-details')
 useEffect(()=>{setName(details?.data.name||store.profile?.display_name||'');setPosition(details?.data.position||'');setNotes(details?.data.notes||'')},[details?.id,details?.version,store.user?.id,store.demo])
 useEffect(()=>{setShowDebt(Boolean(details?.data.showDebt))},[details?.id,details?.version,store.demo])
 const totals=estateAmounts(store.accounts,store.records),held=trustShare(store.accounts,store.records)
 const people=estatePeople(family.members,{id:store.user?.id||'self',name:details?.data.name||store.profile?.display_name||'You',email:store.user?.email,position:details?.data.position||'Family head'},totals,demo)
 const metrics=[{label:'Family net worth',value:totals.net,icon:Users,note:demo?`${people.length} family members · Sample data`:'Your totals only'},{label:'Investments & retirement',value:totals.investments,icon:TrendingUp,note:'Included in net worth'},{label:'Held in trust',value:held.held,icon:Landmark,note:hidden?'Amounts hidden':`${held.percent.toFixed(0)}% of recorded assets`}]
 if(showDebt)metrics.push({label:'Debts',value:totals.debt,icon:Landmark,note:'Included in net worth'})
 const [access,setAccess]=useState(false)
 const save=async()=>{if(demo||saving)return;setSaving(true);try{const saved=await store.saveRecord('office-family-details',{...details?.data,name,position,notes,showDebt},details);if(saved)setCustomize(false)}finally{setSaving(false)}}
 return <div className="space-y-5 min-w-0"><PageTutorial topic="family-estate" />
   <div className="flex flex-wrap justify-between items-center gap-3"><div><h2 className="text-xl font-semibold">Family estate</h2><p className="text-xs text-muted-foreground mt-1">{demo?'Turner family · Sample data · Nothing is saved':'Family overview · Totals stay private'}</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={()=>setCustomize(true)}><Settings2 className="size-4"/>Customize</Button><Button variant="outline" size="sm" onClick={()=>setAccess(true)}><Users className="size-4"/>Access & advisors<ArrowUpRight className="size-3.5"/></Button></div></div>
   <div className={`grid gap-3 sm:grid-cols-2 ${showDebt?'xl:grid-cols-4':'lg:grid-cols-3'}`}>{metrics.map(({label,value,icon:Icon,note})=><Card key={label} className="office-chart-panel rounded-lg"><CardContent className="p-4"><p className="text-xs font-semibold uppercase flex items-center gap-2"><Icon className="size-4 text-accent"/>{label}</p><p className="text-2xl font-semibold mt-2 break-words">{store.loading?'Loading...':money(value)}</p><p className="text-xs text-muted-foreground mt-1">{note}</p></CardContent></Card>)}</div>
   <section className="office-chart-panel rounded-lg border border-border bg-card text-card-foreground p-4 sm:p-6 shadow-sm">
     <div className="flex justify-between items-center gap-3 mb-2"><h3 className="font-semibold">Each person</h3><Badge variant="outline"><LockKeyhole className="size-3 mr-1"/>Totals only</Badge></div>
     {family.error?<div role="alert" className="text-sm text-destructive py-4">{family.error}<Button variant="link" onClick={()=>void family.refresh()}>Try again</Button></div>:family.loading?<p className="text-sm text-muted-foreground py-4">Loading your family...</p>:<div className="divide-y divide-border">{people.map(p=>{
       const percent=p.amounts&&totals.net>0?Math.max(0,Math.min(100,p.amounts.net/totals.net*100)):0
       return <div key={p.id} className="py-4 space-y-2"><div className="flex flex-wrap justify-between items-start gap-x-4 gap-y-2"><div className="min-w-0 flex-1"><p className="text-sm font-semibold break-words">{p.full_name}{p.self?' (you)':''}<span className="text-xs font-normal text-muted-foreground"> · {p.family_position||'Family member'}</span></p><p className="text-xs text-muted-foreground mt-1">{p.amounts?<>Cash {money(p.amounts.cash)} · Investments {money(p.amounts.investments)} · Owed {money(p.amounts.debt)}</>:<><LockKeyhole className="inline size-3 mr-1"/>Private · Totals not shared{p.status&&p.status!=='active'?` · ${p.status}`:''}</>}</p></div><div className="text-right shrink-0">{p.amounts?<><p className="text-sm font-semibold">{money(p.amounts.net)}</p><p className="text-xs text-muted-foreground">{hidden?'':demo?`${percent.toFixed(1)}%`:'Your net worth'}</p></>:<Button variant="ghost" size="sm" onClick={()=>setAccess(true)}>View access<ArrowUpRight className="size-3"/></Button>}</div></div>
         {p.amounts&&!hidden&&<svg className="w-full h-1.5" viewBox="0 0 1000 6" preserveAspectRatio="none" role="img" aria-label={`${p.full_name}: ${percent.toFixed(1)}% of displayed net worth`}><defs><linearGradient id={`${gradientId}-${p.id}`}><stop offset="0%" stopColor="hsl(var(--accent))"/><stop offset="100%" stopColor="hsl(var(--secondary))"/></linearGradient></defs><rect width="1000" height="6" rx="3" fill="hsl(var(--muted))"/><rect width={percent*10} height="6" rx="3" fill={`url(#${gradientId}-${p.id})`}/></svg>}
       </div>
     })}</div>}
     {!demo&&family.members.filter(m=>!m.office_role).length===0&&<div className="border-t border-border pt-4 text-sm text-muted-foreground">No relatives connected yet.<Button variant="link" className="text-foreground" onClick={()=>setAccess(true)}>Manage family access<ArrowUpRight className="size-3"/></Button></div>}
   </section>
   {!demo&&<p className="text-xs text-muted-foreground flex gap-2"><LockKeyhole className="size-4 shrink-0"/>Only your saved accounts are included. Relatives' totals remain private until secure sharing is available.</p>}
   <Dialog open={access} onOpenChange={setAccess}><DialogContent className="max-w-2xl max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>Invite people</DialogTitle><DialogDescription>Add family members and advisors to your family office.</DialogDescription></DialogHeader><OfficeAccess embedded/></DialogContent></Dialog>
   <Dialog open={customize} onOpenChange={setCustomize}><DialogContent><DialogHeader><DialogTitle>Customize family estate</DialogTitle><DialogDescription>{demo?'Sample settings. Nothing is saved.':'Your display details and estate summary.'}</DialogDescription></DialogHeader><div className="space-y-4"><label className="block text-sm space-y-1">Name<Input value={name} onChange={e=>setName(e.target.value)} disabled={demo}/></label><label className="block text-sm space-y-1">Trust position<Input value={position} onChange={e=>setPosition(e.target.value)} disabled={demo}/></label><label className="block text-sm space-y-1">Family details<Input value={notes} onChange={e=>setNotes(e.target.value)} disabled={demo}/></label><label className="flex gap-2 items-center text-sm"><Checkbox checked={showDebt} onCheckedChange={v=>setShowDebt(v===true)} disabled={demo}/>Show a separate debts summary</label><Button disabled={demo||saving} onClick={()=>void save()}>{saving?'Saving...':'Save changes'}</Button></div></DialogContent></Dialog>
 </div>
}
