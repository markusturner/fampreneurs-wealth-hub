import { createContext, useContext, useState, type ReactNode } from 'react'
import { useBanking, type BankingStore } from '@/components/banking/useBanking'
import { BOOKS } from '@/lib/banking'
import type { BookFilter, Period } from '@/lib/family-office'
import { Choice } from '@/components/banking/BankingFields'
import { Button } from '@/components/ui/button'
import { Eye, EyeOff } from 'lucide-react'
import { useOfficeMembers } from './useOfficeMembers'
type OfficeState = { store:BankingStore; family:ReturnType<typeof useOfficeMembers>; books:BookFilter; setBooks:(b:BookFilter)=>void; hidden:boolean; setHidden:(hidden:boolean)=>void; hideBooks:boolean; setHideBooks:(hidden:boolean)=>void; money:(n:number)=>string; period:Period; setPeriod:(p:Period)=>void; open:(target:string,tab?:string,section?:string)=>void }
const Context=createContext<OfficeState|null>(null)
export function OfficeProvider({children,open,inlineControls=false}:{children:ReactNode;open:OfficeState['open'];inlineControls?:boolean}) {
 const store=useBanking();const [books,setBooks]=useState<BookFilter>('All');const [hidden,setHidden]=useState(false);const [period,setPeriod]=useState<Period>('Month')
 const [hideBooks,setHideBooks]=useState(false)
 const family=useOfficeMembers(store.user?.id,store.demo)
 const money=(n:number)=>hidden?'••••':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n)
 return <Context.Provider value={{store,family,books,setBooks,hidden,setHidden,hideBooks,setHideBooks,money,period,setPeriod,open}}>{!inlineControls&&<div className="mb-5"><OfficeControls /></div>}{store.error&&<div role="alert" className="border border-destructive rounded-md p-3 mb-4 text-sm flex flex-wrap gap-2 justify-between"><span>{store.error}</span><Button variant="outline" size="sm" onClick={()=>void store.refresh()}>Try again</Button></div>}{children}{!inlineControls&&<p className="text-xs text-muted-foreground border-t border-border pt-4 mt-6">Education, not tax or legal advice.</p>}</Context.Provider>
}
export function OfficeControls() {
 const {books,setBooks,hidden,setHidden,hideBooks}=useOffice()
 return <div className="flex flex-wrap items-center gap-2">{!hideBooks&&<Choice label="Books" value={books} options={['All',...BOOKS]} className="w-36" onChange={v=>setBooks(v as BookFilter)}/>}<Button variant="ghost" size="icon" aria-label={hidden?'Show amounts':'Hide amounts'} title={hidden?'Show amounts':'Hide amounts'} onClick={()=>setHidden(!hidden)}>{hidden?<EyeOff/>:<Eye/>}</Button></div>
}
export function useOffice(){const value=useContext(Context);if(!value)throw new Error('Family Office provider is missing');return value}
export function useOptionalOffice(){return useContext(Context)}
