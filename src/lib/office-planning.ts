import { accountValue, inBooks, type BookFilter } from './family-office'
import { accountSection, type BankingAccount, type BankingRecord, type BankingTransaction } from './banking'
export function usualBudget(transactions:BankingTransaction[],books:BookFilter,now=new Date()) {
  const from=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-3,1)).toISOString().slice(0,10),to=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)).toISOString().slice(0,10)
  const rows=inBooks(transactions,books).filter(t=>t.date>=from&&t.date<to)
  const fromOtherBooks=(t:BankingTransaction)=>t.books==='Personal'&&t.amount>0&&(t.transfer||/owner draw|distribution/i.test(t.category))&&!rows.some(o=>o.id!==t.id&&o.books===t.books&&o.transfer&&o.amount===-t.amount&&Math.abs(Date.parse(o.date)-Date.parse(t.date))<=3*86400000)
  const selfPay=rows.filter(fromOtherBooks).reduce((s,t)=>s+t.amount,0)/3
  const income=rows.filter(t=>t.amount>0&&(!t.transfer&&!/transfer|owner draw|distribution/i.test(t.category)||fromOtherBooks(t))).reduce((s,t)=>s+t.amount,0)/3
  const spending:Record<string,number>={}
  for(const t of rows)if(t.amount<0&&!t.transfer&&!/transfer|owner draw|loan payment/i.test(t.category))spending[t.category]=(spending[t.category]||0)-t.amount/3
  return {income,selfPay,spending,percentages:Object.fromEntries(Object.entries(spending).map(([k,v])=>[k,income?Math.round(v/income*1000)/10:0]))}
}
export function receiptNeeded(amount:number,receipt?:string){return amount>=250&&!receipt}
export function forecastCash(accounts:BankingAccount[],records:BankingRecord[],books:BookFilter,income:number,spending:number,now=new Date()){
  let cash=inBooks(accounts,books).filter(a=>accountSection(a)==='Bank & cards').reduce((s,a)=>s+Math.max(0,accountValue(a)),0)
  const debt=inBooks(records,books).filter(r=>r.kind==='debt').reduce((s,r)=>s+Number(r.data.payment||0),0)
  return Array.from({length:6},(_,i)=>{cash+=income-spending-debt;return {month:new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+i+1,1)).toISOString().slice(0,7),cash,income,spending,debt}})
}
export function nextDue(date:string,repeat:string){const d=new Date(date+'T00:00:00Z');const day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+(repeat==='Every year'?12:repeat==='Every quarter'?3:1));const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,last));return d.toISOString().slice(0,10)}
export function officeCalendarFile(events:{id:string;title:string;date:string;time?:string;repeat?:string;notes?:string}[]){
 const escape=(v:string)=>v.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TruHeirs//Family Office//EN',...events.flatMap(e=>['BEGIN:VEVENT',`UID:${e.id}@truheirs.app`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').split('.')[0]}Z`,e.time?`DTSTART:${e.date.replace(/-/g,'')}T${e.time.replace(':','')}00`:`DTSTART;VALUE=DATE:${e.date.replace(/-/g,'')}`,`SUMMARY:${escape(e.title)}`,`DESCRIPTION:${escape(e.notes||'')}`,...(e.repeat&&e.repeat!=='One time'?[`RRULE:FREQ=${e.repeat==='Every year'?'YEARLY':'MONTHLY'}${e.repeat==='Every quarter'?';INTERVAL=3':''}`]:[]),'END:VEVENT']),'END:VCALENDAR'].join('\r\n')
}