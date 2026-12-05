import Papa from 'papaparse'
import { XMLParser } from 'fast-xml-parser'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { normalizedSign } from '@/lib/banking'
export type ImportRow = {id:string;date:string;description:string;amount:number;category:string;balance?:number;transfer?:boolean}
export type ParsedStatement = {rows:ImportRow[];opening:number|null;closing:number|null;endDate:string|null}
export async function readPdf(file:File) {
  const pdfjs = await import('pdfjs-dist');pdfjs.GlobalWorkerOptions.workerSrc=workerUrl
  const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())});const pdf=await task.promise
  try{if(pdf.numPages>100)throw new Error('Upload a statement with 100 pages or fewer.');const lines:string[]=[];for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n);const text=await page.getTextContent();lines.push(text.items.map(item=>'str'in item?item.str:'').join(' '))}const text=lines.join('\n');if(text.trim().length<30)throw new Error('This PDF is a scanned image. Upload a CSV or a PDF with readable text.');return text}finally{await task.destroy()}
}
export function parseAmount(value:any) {const s=String(value??'').trim();if(!s)return null;const n=Number(s.replace(/[$,()\s]/g,''));if(!Number.isFinite(n))return null;return /^\(/.test(s)?-n:n}
function isoDate(value:any) {const s=String(value||'');if(/^\d{8}/.test(s))return `${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`;const d=new Date(s);return isNaN(d.getTime())?'':d.toISOString().slice(0,10)}
export function parseStatement(text:string,extension:string):ParsedStatement {
  const rows:ImportRow[]=[];let closing:number|null=null;let opening:number|null=null;let endDate:string|null=null
  if(['ofx','qfx'].includes(extension)) {
    const clean=text.slice(text.indexOf('<OFX')).replace(/<([A-Z0-9_.]+)>([^<\r\n]+)(?=\s*<|\s*$)/g,'<$1>$2</$1>')
    const xml=new XMLParser({ignoreAttributes:false,parseTagValue:false}).parse(clean)
    const scan=(v:any)=>{if(!v||typeof v!=='object')return;if(v.STMTTRN){for(const r of Array.isArray(v.STMTTRN)?v.STMTTRN:[v.STMTTRN]){const description=String(r.NAME||r.MEMO||'Transaction');const amount=parseAmount(r.TRNAMT);const date=isoDate(r.DTPOSTED);if(amount!==null&&date)rows.push({id:String(r.FITID||`${date}-${amount}-${description}`),date,description,amount:normalizedSign(description,amount),category:'Uncategorized'})}}if(v.LEDGERBAL){closing=parseAmount(v.LEDGERBAL.BALAMT);endDate=isoDate(v.LEDGERBAL.DTASOF)}for(const child of Object.values(v))if(typeof child==='object')scan(child)};scan(xml)
  } else {
    const parsed=Papa.parse<Record<string,string>>(text,{header:true,skipEmptyLines:true,transformHeader:h=>h.trim().toLowerCase().replace(/[^a-z0-9]/g,'')})
    if(parsed.errors.some(e=>e.type==='Quotes'))throw new Error('The CSV has broken quotes. Download it again from your bank.')
    for(const [i,r] of parsed.data.entries()) {const date=isoDate(r.date||r.transactiondate||r.posteddate||r.postingdate);const description=r.description||r.memo||r.payee||r.name||r.statementdescription||'';let amount=parseAmount(r.amount||r.transactionamount);if(amount===null){const credit=parseAmount(r.credit||r.deposit||r.moneyin),debit=parseAmount(r.debit||r.withdrawal||r.moneyout);if(credit!==null||debit!==null)amount=(credit||0)-Math.abs(debit||0)}if(!date||amount===null||!description){if(Object.values(r).some(Boolean))throw new Error(`Row ${i+2} needs a valid date, description, and amount.`);continue}if(/pending/i.test(r.status||''))continue;rows.push({id:r.id||r.transactionid||r.reference||`${date}-${amount}-${description}`,date,description,amount:normalizedSign(description,amount),category:r.category||'Uncategorized',balance:parseAmount(r.balance||r.runningbalance)??undefined,transfer:/transfer/i.test(r.type||r.category||'')})}
    const balanced=rows.filter(r=>r.balance!==undefined).sort((a,b)=>a.date.localeCompare(b.date));if(balanced.length){closing=balanced.at(-1)?.balance??null;endDate=balanced.at(-1)?.date??null;opening=(balanced[0].balance??0)-balanced[0].amount}
  }
  if(!rows.length)throw new Error('No transactions found. Use a CSV with Date, Description, and Amount, or an OFX/QFX bank export.')
  return {rows,opening,closing,endDate}
}
