import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/integrations/supabase/client'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'
import { useUserRole } from '@/hooks/useUserRole'
import { useDfoDemo } from '@/lib/dfo-demo'
import { Loader2, Mail, Plus, Trash2, Crown, X, CheckCircle2, Circle } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { removeHandoffStep } from '@/lib/office-handoff'
import { useOptionalOffice } from '@/components/family-office/OfficeContext'

interface Successor {
  id: string; name: string; email: string; role: string | null; deadline: string
  status: string; progress: number; reminders_sent: number; created_at: string
  step_list?: string[]; steps?: Record<string, boolean>
}

const STATUS: Record<string, { label: string; className: string }> = {
  sent: { label: 'Sent', className: 'border-muted-foreground/40 text-muted-foreground' },
  opened: { label: 'Opened', className: 'border-accent/50 text-accent' },
  in_progress: { label: 'In progress', className: 'border-primary/60 text-foreground' },
  completed: { label: 'Completed', className: 'border-emerald-500/60 text-emerald-600' },
  overdue: { label: 'Overdue', className: 'border-destructive/60 text-destructive' },
}

const DEMO: Successor[] = [
  { id: 'd1', name: 'Jordan Turner', email: 'jordan@example.com', role: 'Chairman', deadline: '2026-10-30', status: 'in_progress', progress: 67, reminders_sent: 1, created_at: '', step_list: ['Review the Family Trust documents', 'Meet with the trust attorney', 'Take over the business bank login'], steps: { s0: true, s1: true } },
  { id: 'd2', name: 'Maya Turner', email: 'maya@example.com', role: 'Treasurer', deadline: '2026-10-15', status: 'completed', progress: 100, reminders_sent: 0, created_at: '' },
  { id: 'd3', name: 'Chris Turner', email: 'chris@example.com', role: 'Trustee', deadline: '2026-09-20', status: 'overdue', progress: 20, reminders_sent: 3, created_at: '' },
]

export function HandoffSuccessors() {
  const { user } = useAuth()
  const { isFamilyOfficeOnly } = useUserRole()
  const demo = useDfoDemo()
  const office = useOptionalOffice()
  const companyDocuments = office?.store.records.some(r=>r.kind==='office-document'&&/company/.test(r.data.slot))
  const companySteps=['Read the operating agreement.','Get the EIN letter and business bank list.','Meet the company attorney or CPA.','Learn the yearly filings.','Know who the members and managers are.']
  const { toast } = useToast()
  const [list, setList] = useState<Successor[]>([])
  const [form, setForm] = useState({ name: '', email: '', role: '', deadline: '' })
  const [steps, setSteps] = useState<string[]>([''])
  const [busy, setBusy] = useState<string | null>(null)
  const [editing, setEditing] = useState<Successor | null>(null)
  const [stage, setStage] = useState(0)
  const canEdit = !isFamilyOfficeOnly

  const load = async () => {
    if (!user?.id) return
    const { data } = await supabase.from('handoff_successors' as any).select('*').eq('owner_id', user.id).order('created_at', { ascending: false })
    setList((data as any) || [])
  }
  useEffect(() => { load() }, [user?.id])

  const invite = async (id: string) => {
    const { data, error } = await supabase.functions.invoke('handoff-invite', { body: { id, origin: window.location.origin } })
    if (error || data?.error) throw new Error(data?.error || 'Email could not be sent')
  }

  const add = async () => {
    if (demo) return toast({ title: 'Demo changes are not saved' })
    if (!user?.id || !form.name.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim()) || !form.deadline) {
      return toast({ title: 'Add a name, valid email, and deadline', variant: 'destructive' })
    }
    setBusy('add')
    const { data, error } = await supabase.from('handoff_successors' as any).insert({
      owner_id: user.id, name: form.name.trim(), email: form.email.trim(), role: form.role.trim() || null, deadline: form.deadline, step_list: steps.map(t => t.trim()).filter(Boolean),
    }).select('id').single()
    if (error) { setBusy(null); return toast({ title: 'Could not save', description: error.message, variant: 'destructive' }) }
    try { await invite((data as any).id); toast({ title: `Handoff email sent to ${form.name}` }) }
    catch (e) { toast({ title: 'Saved, but the email failed', description: (e as Error).message, variant: 'destructive' }) }
    setForm({ name: '', email: '', role: '', deadline: '' }); setSteps(['']); setStage(0)
    setBusy(null); load()
  }

  const resend = async (s: Successor) => {
    if (demo) return toast({ title: 'Demo changes are not saved' })
    setBusy(s.id)
    try { await invite(s.id); toast({ title: `Resent to ${s.name}` }) }
    catch (e) { toast({ title: 'Email failed', description: (e as Error).message, variant: 'destructive' }) }
    setBusy(null)
  }

  const remove = async (s: Successor) => {
    if (demo) return toast({ title: 'Demo changes are not saved' })
    await supabase.from('handoff_successors' as any).delete().eq('id', s.id)
    load()
  }

  const rows = demo ? DEMO : list
  const update = async (s:Successor, patch:Partial<Successor>) => {
    if (demo || !user) return
    const {error}=await supabase.from('handoff_successors' as any).update(patch).eq('id',s.id).eq('owner_id',user.id)
    if(error){toast({title:'Could not save handoff',description:error.message,variant:'destructive'});return false}
    await load();return true
  }

  return (
    <div className="space-y-4">
      {canEdit && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><Crown className="h-4 w-4 text-accent" /> Prepare a handoff</CardTitle>
            <CardDescription>{stage === 0 ? 'Choose who will take over and which role they will handle.' : stage === 1 ? 'List the tasks they should finish before taking over.' : 'Check the details below, then send their handoff invitation.'}</CardDescription>
          </CardHeader>
          <CardContent>
            <nav aria-label="Handoff steps" className="grid grid-cols-3 gap-2 mb-5">
              {['Choose a person', 'Add their tasks', 'Review & send'].map((label, index) => <Button key={label} variant={stage === index ? 'secondary' : 'ghost'} className="h-auto min-h-10 whitespace-normal text-xs sm:text-sm" aria-current={stage === index ? 'step' : undefined} onClick={() => setStage(index)}>{index + 1}. {label}</Button>)}
            </nav>
            {stage === 0 && <div className="grid gap-3 sm:grid-cols-2 items-end">
              <div className="space-y-1.5"><Label>Name</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Full name" /></div>
              <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="name@email.com" /></div>
              <div className="space-y-1.5"><Label>Role they take over</Label><Input value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} placeholder="Chairman, Trustee..." /></div>
              <div className="space-y-1.5"><Label>Deadline</Label><Input type="date" value={form.deadline} min={new Date().toISOString().slice(0, 10)} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} /></div>
            </div>}
            {stage === 1 && <div className="space-y-2">
              <Label>Steps for this successor</Label>
              {companyDocuments&&<Button variant="outline" size="sm" disabled={demo} onClick={()=>setSteps(current=>[...new Set([...current.filter(Boolean),...companySteps])])}>Add steps from company documents</Button>}
              {steps.map((t, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-5 text-right">{i + 1}.</span>
                  <Input value={t} placeholder="What do they need to do?" onChange={e => setSteps(a => a.map((x, j) => j === i ? e.target.value : x))} />
                  <Button size="icon" variant="ghost" aria-label="Remove step" onClick={() => setSteps(a => a.length > 1 ? a.filter((_, j) => j !== i) : [''])}><X className="h-4 w-4" /></Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => setSteps(a => [...a, ''])}><Plus className="h-4 w-4 mr-1" /> Add step</Button>
            </div>}
            {stage === 2 && <div className="space-y-4 text-sm">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div><dt className="text-muted-foreground">Successor</dt><dd className="font-medium break-words">{form.name || 'Not entered'}</dd></div>
                <div><dt className="text-muted-foreground">Email</dt><dd className="break-all">{form.email || 'Not entered'}</dd></div>
                <div><dt className="text-muted-foreground">Role</dt><dd>{form.role || 'Not entered'}</dd></div>
                <div><dt className="text-muted-foreground">Deadline</dt><dd>{form.deadline || 'Not entered'}</dd></div>
              </dl>
              <ol className="list-decimal pl-5 space-y-1">{steps.filter(t => t.trim()).map((step, index) => <li key={index}>{step}</li>)}</ol>
              <p className="text-xs text-muted-foreground">Their invitation includes these tasks and the deadline. Track their progress in My handoffs below.</p>
            </div>}
            <div className="mt-5 flex justify-between gap-2">
              <Button variant="outline" disabled={stage === 0} onClick={() => setStage(current => current - 1)}>Back</Button>
              {stage < 2 ? <Button variant="secondary" onClick={() => setStage(current => current + 1)}>{stage === 0 ? 'Next: Add tasks' : 'Next: Review'}</Button> : <Button variant="secondary" onClick={add} disabled={demo || busy === 'add'}>{busy === 'add' ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Mail className="h-4 w-4 mr-2" />}Send handoff invitation</Button>}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">My handoffs</CardTitle>
          <CardDescription>Everyone you have named and how far along they are.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No successors yet.</p>
          ) : rows.map(s => {
            const st = STATUS[s.status] || STATUS.sent
            return (
              <div key={s.id} className="rounded-lg border p-3 space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{s.name}{s.role ? <span className="text-muted-foreground font-normal"> - {s.role}</span> : null}</p>
                  <p className="text-xs text-muted-foreground truncate">{s.email} · Due {new Date(s.deadline + 'T00:00:00').toLocaleDateString()}{s.reminders_sent ? ` · ${s.reminders_sent} reminder${s.reminders_sent > 1 ? 's' : ''} sent` : ''}</p>
                </div>
                <div className="flex items-center gap-2 sm:w-40"><Progress value={s.progress} className="h-2" /><span className="text-xs w-9 text-right">{s.progress}%</span></div>
                <Badge variant="outline" className={`justify-center sm:w-24 ${st.className}`}>{st.label}</Badge>
                {canEdit && (
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" disabled={demo} onClick={()=>setEditing(s)}>Edit</Button>
                    <Button size="icon" variant="ghost" onClick={() => resend(s)} disabled={busy === s.id || s.status === 'completed'} aria-label="Resend email">
                      {busy === s.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => remove(s)} aria-label="Remove"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                )}
              </div>
              {!!s.step_list?.length && (
                <ul className="space-y-1 border-t pt-2">
                  {s.step_list.map((t, i) => {
                    const done = !!s.steps?.[`s${i}`]
                    return (
                      <li key={i} className="flex items-center gap-2 text-xs">
                        <Checkbox aria-label={`${s.name}: ${t}`} checked={done} disabled={!canEdit||demo} onCheckedChange={v=>{const next={...s.steps,[`s${i}`]:v===true};const count=s.step_list?.filter((_,j)=>next[`s${j}`]).length||0;void update(s,{steps:next,progress:Math.round(count/(s.step_list?.length||1)*100)})}} />
                        <span className={done ? 'line-through text-muted-foreground' : ''}>{t}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
              </div>
            )
          })}
        </CardContent>
      </Card>
      <Dialog open={!!editing} onOpenChange={v=>!v&&setEditing(null)}><DialogContent className="bg-card max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>Edit handoff</DialogTitle></DialogHeader>{editing&&<form className="space-y-3" onSubmit={async e=>{e.preventDefault();if(await update(editing,{name:editing.name,email:editing.email,role:editing.role,deadline:editing.deadline,step_list:editing.step_list,steps:editing.steps,progress:editing.progress}))setEditing(null)}}><Label>Name<Input required value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></Label><Label>Email<Input required type="email" value={editing.email} onChange={e=>setEditing({...editing,email:e.target.value})}/></Label><Label>Role<Input value={editing.role||''} onChange={e=>setEditing({...editing,role:e.target.value})}/></Label><Label>Deadline<Input required type="date" value={editing.deadline} onChange={e=>setEditing({...editing,deadline:e.target.value})}/></Label>{(editing.step_list||[]).map((step,i)=><div key={i} className="flex gap-2"><Input aria-label={`Step ${i+1}`} value={step} onChange={e=>setEditing({...editing,step_list:editing.step_list?.map((s,j)=>j===i?e.target.value:s)})}/><Button type="button" variant="ghost" size="icon" aria-label={`Remove step ${i+1}`} onClick={()=>setEditing({...editing,...removeHandoffStep(editing.step_list||[],editing.steps||{},i)})}><X/></Button></div>)}<Button type="button" variant="outline" onClick={()=>setEditing({...editing,step_list:[...editing.step_list||[],'']})}><Plus/>Add step</Button><Button type="submit" variant="secondary" disabled={demo}>Save handoff</Button></form>}</DialogContent></Dialog>
    </div>
  )
}
