import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
export function Choice({value,onChange,options,label,className='',labels={}}:{value:string;onChange:(v:string)=>void;options:readonly string[];label:string;className?:string;labels?:Record<string,string>}) {
  return <Select value={value || '__none'} onValueChange={v=>onChange(v==='__none'?'':v)}><SelectTrigger className={`min-w-0 ${className}`} aria-label={label}><SelectValue placeholder={label}/></SelectTrigger><SelectContent>{!value&&<SelectItem value="__none">Choose {label.toLowerCase()}</SelectItem>}{[...new Set(options)].filter(Boolean).map(o=><SelectItem key={o} value={o}>{labels[o]||o}</SelectItem>)}</SelectContent></Select>
}
export function Field({label,value,onChange,type='text',required=false}:{label:string;value:any;onChange:(v:string)=>void;type?:string;required?:boolean}) {
  const id=label.toLowerCase().replace(/\W/g,'-')
  return <div className="space-y-1.5 min-w-0"><Label htmlFor={id}>{label}</Label><Input id={id} type={type} step={type==='number'?'any':undefined} required={required} value={value??''} onChange={e=>onChange(e.target.value)}/></div>
}
