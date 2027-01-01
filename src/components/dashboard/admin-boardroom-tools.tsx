import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Search } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useDebounce } from '@/hooks/useDebounce'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { BOARDROOM_TOOLS, endOfDayIso, localDay, type BoardroomTool } from '@/lib/boardroom-tools'

interface AccessRow { user_id: string; tool: BoardroomTool; enabled: boolean; expires_at: string | null }
interface Member { user_id: string; name: string; email: string; staff: boolean; access: Partial<Record<BoardroomTool, AccessRow>> }

async function findMembers(search: string): Promise<Member[]> {
  // Quoted so commas and brackets in a search stay part of the name.
  const pattern = `"%${search.replace(/[\\%_]/g, '\\$&').replace(/[\\"]/g, '\\$&')}%"`
  const { data: people, error } = await supabase.from('profiles').select('user_id, display_name, first_name, last_name, email')
    .or(['display_name', 'first_name', 'last_name', 'email'].map(column => `${column}.ilike.${pattern}`).join(',')).order('display_name').limit(20)
  if (error) throw error
  const ids = people.map(p => p.user_id)
  if (!ids.length) return []
  const [access, roles] = await Promise.all([
    supabase.from('tool_access' as any).select('user_id, tool, enabled, expires_at').in('user_id', ids).eq('tool', 'trade_journal'),
    supabase.from('user_roles').select('user_id').in('user_id', ids).in('role', ['admin', 'owner']),
  ])
  if (access.error) throw access.error
  if (roles.error) throw roles.error
  const rows = access.data as unknown as AccessRow[]
  const staff = new Set(roles.data.map(r => r.user_id))
  return people.map(p => ({
    user_id: p.user_id, email: p.email || '', staff: staff.has(p.user_id),
    name: p.display_name || [p.first_name, p.last_name].filter(Boolean).join(' ') || p.email || 'Member',
    access: Object.fromEntries(rows.filter(r => r.user_id === p.user_id).map(r => [r.tool, r])),
  }))
}

export function AdminBoardroomTools() {
  const [search, setSearch] = useState('')
  const term = useDebounce(search.trim(), 300)
  const results = useQuery({ queryKey: ['boardroom-tools-members', term], enabled: term.length >= 2, queryFn: () => findMembers(term) })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Boardroom tools</CardTitle>
        <CardDescription>Choose who can use AI Trade Journal. It is off until you turn it on. Admins and owners always have access.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search members by name or email" placeholder="Search by name or email" value={search} onChange={event => setSearch(event.target.value)} className="pl-9" />
        </div>
        {results.isLoading && <Loader2 aria-label="Searching" className="h-5 w-5 animate-spin text-muted-foreground" />}
        {results.isError && <p role="alert" className="text-sm text-destructive">We couldn&rsquo;t search members. Try again.</p>}
        {results.data?.length === 0 && <p className="text-sm text-muted-foreground">No members found.</p>}
        {results.data && results.data.length > 0 && <div className="divide-y divide-border">{results.data.map(member => <MemberTools key={member.user_id} member={member} />)}</div>}
      </CardContent>
    </Card>
  )
}

function MemberTools({ member }: { member: Member }) {
  return (
    <div role="group" aria-label={member.name} className="grid gap-4 py-4 lg:grid-cols-[1fr_1fr] lg:items-start">
      <div className="min-w-0"><p className="font-medium">{member.name}</p><p className="break-all text-sm text-muted-foreground">{member.email}</p>{member.staff && <p className="text-sm">Always has access</p>}</div>
      {!member.staff && BOARDROOM_TOOLS.map(({ tool, name }) => <ToolSwitch key={tool} userId={member.user_id} tool={tool} name={name} row={member.access[tool]} />)}
    </div>
  )
}

function ToolSwitch({ userId, tool, name, row }: { userId: string; tool: BoardroomTool; name: string; row?: AccessRow }) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const enabled = row?.enabled ?? false
  const day = row?.expires_at ? localDay(new Date(row.expires_at)) : ''
  const ended = enabled && !!row?.expires_at && new Date(row.expires_at) <= new Date()
  const id = `${tool}-${userId}`

  const save = async (patch: { enabled?: boolean; expires_at?: string | null }) => {
    setBusy(true)
    setProblem('')
    const { error } = await supabase.from('tool_access' as any)
      .upsert({ user_id: userId, tool, enabled, expires_at: row?.expires_at ?? null, ...patch } as any, { onConflict: 'user_id,tool' })
    if (error) {
      console.error('Tool access save failed', error)
      setProblem('That didn\u2019t save. Try again.')
      toast({ title: 'Could not save access', description: `${name} wasn\u2019t changed.`, variant: 'destructive' })
    } else {
      await queryClient.invalidateQueries({ queryKey: ['boardroom-tools-members'] })
      toast({ title: 'Access saved' })
    }
    setBusy(false)
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3"><Switch id={id} checked={enabled} disabled={busy} onCheckedChange={value => { void save({ enabled: value }) }} /><Label htmlFor={id}>{name}</Label></div>
      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor={`${id}-end`} className="text-sm font-normal text-muted-foreground">End date (optional)</Label>
        <Input key={day} id={`${id}-end`} type="date" aria-label={`${name} end date`} className="w-40" disabled={busy} defaultValue={day}
          onBlur={event => { if (event.target.value !== day && event.target.validity.valid) void save({ expires_at: endOfDayIso(event.target.value) }) }} />
      </div>
      {ended && <p className="text-sm text-destructive">Access has ended. Pick a later date or clear it.</p>}
      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
    </div>
  )
}
