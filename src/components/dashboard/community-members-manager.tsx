import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Search, UserMinus, UserPlus, Users } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { useDebounce } from '@/hooks/useDebounce'
import { HEIRS_AND_SHARES_COMMUNITY_ID, manageableCommunities, memberSearchFilters } from '@/lib/community-groups'

interface Person {
  user_id: string
  display_name: string | null
  first_name: string | null
  last_name: string | null
  email: string | null
}

const PERSON_COLUMNS = 'user_id, display_name, first_name, last_name, email'
const SEARCH_LIMIT = 20
const PAGE = 1000

const personName = (person: Person) =>
  person.display_name?.trim()
  || [person.first_name, person.last_name].filter(Boolean).join(' ').trim()
  || person.email
  || 'Unnamed account'

async function loadCommunities() {
  const { data, error } = await supabase.from('community_groups').select('id, name').order('order_index').order('name')
  if (error) throw error
  return manageableCommunities(data || [])
}

async function loadMembers(groupId: string) {
  const ids: string[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('group_memberships').select('user_id').eq('group_id', groupId).order('user_id').range(from, from + PAGE - 1)
    if (error) throw error
    ids.push(...(data || []).map(row => row.user_id))
    if (!data || data.length < PAGE) break
  }
  const people = new Map<string, Person>()
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await supabase.from('profiles').select(PERSON_COLUMNS).in('user_id', ids.slice(i, i + 200))
    if (error) throw error
    for (const person of data || []) people.set(person.user_id, person)
  }
  return ids
    .map(id => people.get(id) ?? { user_id: id, display_name: null, first_name: null, last_name: null, email: null })
    .sort((a, b) => personName(a).localeCompare(personName(b)))
}

async function searchPeople(search: string) {
  let query = supabase.from('profiles').select(PERSON_COLUMNS)
  for (const filter of memberSearchFilters(search)) query = query.or(filter)
  const { data, error } = await query.order('display_name').limit(SEARCH_LIMIT)
  if (error) throw error
  return (data || []) as Person[]
}

function LoadingRow({ text }: { text: string }) {
  return (
    <p role="status" className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> {text}
    </p>
  )
}

function FailedRow({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
        {text}
        <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>
      </AlertDescription>
    </Alert>
  )
}

function PersonRow({ person, children }: { person: Person; children: React.ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium [overflow-wrap:anywhere]">{personName(person)}</p>
        {person.email && <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{person.email}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </li>
  )
}

export function CommunityMembersManager() {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [typed, setTyped] = useState('')
  const search = useDebounce(typed.trim(), 300)
  const [removing, setRemoving] = useState<Person | null>(null)
  // Keeps the name on screen while the confirmation closes.
  const lastRemoving = useRef<Person | null>(null)
  if (removing) lastRemoving.current = removing

  const communities = useQuery({ queryKey: ['custom-communities'], queryFn: loadCommunities, retry: 1 })
  const community = communities.data?.find(group => group.id === pickedId) ?? communities.data?.[0] ?? null
  const heirsMissing = !!communities.data && !communities.data.some(group => group.id === HEIRS_AND_SHARES_COMMUNITY_ID)

  const members = useQuery({
    queryKey: ['community-members', community?.id],
    queryFn: () => loadMembers(community!.id),
    enabled: !!community,
    retry: 1,
  })
  const canSearch = search.length >= 2
  const results = useQuery({
    queryKey: ['community-member-search', search],
    queryFn: () => searchPeople(search),
    enabled: canSearch && !!community,
    retry: 1,
  })
  const memberIds = new Set((members.data || []).map(member => member.user_id))
  const refreshMembers = (groupId: string) => queryClient.invalidateQueries({ queryKey: ['community-members', groupId] })

  const add = useMutation({
    mutationFn: async ({ person, group }: { person: Person; group: { id: string; name: string } }) => {
      const { error } = await supabase.from('group_memberships').insert({ group_id: group.id, user_id: person.user_id, role: 'member' })
      // The person was already in, for example added by another staff member a moment ago.
      if (error?.code === '23505') return 'already' as const
      if (error) throw error
      return 'added' as const
    },
    onSuccess: async (outcome, { person, group }) => {
      await refreshMembers(group.id)
      toast({ className: '[overflow-wrap:anywhere]', title: outcome === 'added' ? `${personName(person)} was added to ${group.name}` : `${personName(person)} is already in ${group.name}` })
    },
    onError: (error, { person }) => {
      console.error('Error adding community member:', error)
      toast({ className: '[overflow-wrap:anywhere]', title: `Could not add ${personName(person)}`, description: 'Nothing was changed. Please try again.', variant: 'destructive' })
    },
  })

  const remove = useMutation({
    mutationFn: async ({ person, group }: { person: Person; group: { id: string; name: string } }) => {
      const { data, error } = await supabase
        .from('group_memberships').delete().eq('group_id', group.id).eq('user_id', person.user_id).select('id')
      if (error) throw error
      if (data?.length) return
      // Nothing was deleted: fine when the membership is already gone, a failure when it is still there.
      const { data: left, error: checkError } = await supabase
        .from('group_memberships').select('id').eq('group_id', group.id).eq('user_id', person.user_id)
      if (checkError) throw checkError
      if (left?.length) throw new Error('The membership was not removed')
    },
    onSuccess: async (_, { person, group }) => {
      setRemoving(null)
      await refreshMembers(group.id)
      toast({ className: '[overflow-wrap:anywhere]', title: `${personName(person)} was removed from ${group.name}` })
    },
    onError: error => console.error('Error removing community member:', error),
  })

  const confirming = removing ?? lastRemoving.current

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5 shrink-0" /> Community members</CardTitle>
        <CardDescription>
          Add or remove people in a custom community. Programs like The Trust Vault are still managed on each person's account.
          Owners and admins can always see every community.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {communities.isPending && <LoadingRow text="Loading communities..." />}
        {communities.isError && <FailedRow text="Communities could not be loaded." onRetry={() => communities.refetch()} />}
        {heirsMissing && (
          <Alert>
            <AlertDescription>
              Heirs & Shares Boardroom has not been created yet. It will show up here once it is set up.
            </AlertDescription>
          </Alert>
        )}

        {community && (
          <>
            <div className="space-y-2">
              <Label htmlFor="member-community">Community</Label>
              <Select value={community.id} onValueChange={setPickedId}>
                <SelectTrigger id="member-community" className="w-full min-w-0 max-w-md [&>span]:truncate"><SelectValue /></SelectTrigger>
                <SelectContent className="max-w-[calc(100vw-2rem)]">
                  {communities.data?.map(group => <SelectItem key={group.id} value={group.id}>{group.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="member-search">Add someone</Label>
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="member-search"
                  type="search"
                  autoComplete="off"
                  className="pl-9"
                  placeholder="Search by name or email"
                  value={typed}
                  onChange={event => setTyped(event.target.value)}
                />
              </div>
              {canSearch && results.isPending && <LoadingRow text="Searching..." />}
              {canSearch && results.isError && <FailedRow text="The search did not work." onRetry={() => results.refetch()} />}
              {canSearch && results.data?.length === 0 && (
                <p role="status" className="py-3 text-sm text-muted-foreground [overflow-wrap:anywhere]">
                  No TruHeirs account matches "{search}". They need an account before you can add them.
                </p>
              )}
              {canSearch && !!results.data?.length && (
                <>
                  <ul aria-label="Search results" className="max-h-80 divide-y divide-border overflow-y-auto rounded-lg border border-border px-3">
                    {results.data.map(person => {
                      const saving = add.isPending && add.variables?.person.user_id === person.user_id
                      return (
                        <PersonRow key={person.user_id} person={person}>
                          {memberIds.has(person.user_id)
                            ? <Badge variant="secondary"><span className="hidden sm:inline">Already a&nbsp;</span><span className="capitalize sm:lowercase">member</span></Badge>
                            : (
                              <Button
                                size="sm"
                                disabled={add.isPending || !members.data}
                                aria-label={`Add ${personName(person)}`}
                                onClick={() => add.mutate({ person, group: community })}
                              >
                                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Add
                              </Button>
                            )}
                        </PersonRow>
                      )
                    })}
                  </ul>
                  {results.data.length === SEARCH_LIMIT && (
                    <p className="text-xs text-muted-foreground">Showing the first {SEARCH_LIMIT}. Type more of the name or email to narrow it down.</p>
                  )}
                </>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-medium [overflow-wrap:anywhere]">
                In {community.name}{members.data ? ` (${members.data.length})` : ''}
              </h3>
              {members.isPending && <LoadingRow text="Loading members..." />}
              {members.isError && <FailedRow text="Members could not be loaded." onRetry={() => members.refetch()} />}
              {members.data?.length === 0 && (
                <p className="py-3 text-sm text-muted-foreground">Nobody has been added yet. Search above to add the first person.</p>
              )}
              {!!members.data?.length && (
                <ul aria-label="Members" className="max-h-96 divide-y divide-border overflow-y-auto rounded-lg border border-border px-3">
                  {members.data.map(person => (
                    <PersonRow key={person.user_id} person={person}>
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Remove ${personName(person)}`}
                        onClick={() => { remove.reset(); setRemoving(person) }}
                      >
                        <UserMinus className="h-4 w-4" /> <span className="hidden sm:inline">Remove</span>
                      </Button>
                    </PersonRow>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        <AlertDialog open={!!removing} onOpenChange={open => { if (!open && !remove.isPending) setRemoving(null) }}>
          <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
            <AlertDialogHeader>
              <AlertDialogTitle className="[overflow-wrap:anywhere]">
                Remove {confirming ? personName(confirming) : ''} from {community?.name}?
              </AlertDialogTitle>
              <AlertDialogDescription>
                They will no longer be able to open this community. Their account, posts and other programs stay the same.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {remove.isError && (
              <Alert variant="destructive">
                <AlertDescription>They could not be removed. Nothing was changed. Please try again.</AlertDescription>
              </Alert>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel>
              <Button
                variant="destructive"
                disabled={remove.isPending}
                onClick={() => { if (removing && community) remove.mutate({ person: removing, group: community }) }}
              >
                {remove.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Remove
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}
