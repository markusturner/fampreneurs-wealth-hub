import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, BriefcaseBusiness, UserPlus, ArrowUpRight, LockKeyhole } from 'lucide-react'
import { useOffice } from './OfficeContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AddFamilyOfficeMemberDialog } from '@/components/dashboard/family-office-member-dialog'

export function OfficeAccess({ embedded = false }: { embedded?: boolean } = {}) {
  const { family, store, open } = useOffice()
  const navigate = useNavigate()
  const [addAdvisor, setAddAdvisor] = useState(false)
  const relatives = family.members.filter(m => !m.office_role)
  const advisors = family.members.filter(m => m.office_role)
  return <div className="space-y-5">
    {!embedded && <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">Access & advisors</h2>
      <Button variant="outline" onClick={() => open('estate')}><Users className="size-4" />Family estate</Button>
    </div>}
    {family.error && <div role="alert" className="text-sm text-destructive">{family.error}<Button variant="link" onClick={() => void family.refresh()}>Try again</Button></div>}
    {family.loading ? <p className="text-sm text-muted-foreground">Loading family access...</p> : <>
      {([{ title: 'Family members', people: relatives, icon: Users }, { title: 'Advisors', people: advisors, icon: BriefcaseBusiness }]).map(({ title, people, icon: Icon }) => <section key={title} className="office-chart-panel rounded-lg border border-border bg-card text-card-foreground p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="flex items-center gap-2 font-semibold"><Icon className="size-4 text-accent" />{title}<span className="text-sm font-normal text-muted-foreground">({people.length})</span></h3>
          <Button variant="outline" size="sm" disabled={store.demo} onClick={() => title === 'Advisors' ? setAddAdvisor(true) : navigate('/members')}>
            {title === 'Advisors' ? <UserPlus className="size-4" /> : <ArrowUpRight className="size-4" />}{title === 'Advisors' ? 'Add advisor' : 'Manage family access'}
          </Button>
        </div>
        {people.length ? <div className="divide-y divide-border">{people.map(member => <div key={member.id} className="flex flex-wrap justify-between items-center gap-3 py-3">
          <div className="min-w-0"><p className="font-medium text-sm break-words">{member.full_name}</p><p className="text-xs text-muted-foreground">{member.office_role || member.family_position}</p></div>
          <Badge variant="outline" className="capitalize">{member.status || 'Not invited'}</Badge>
        </div>)}</div> : <p className="text-sm text-muted-foreground">{title === 'Advisors' ? 'No advisors added yet.' : 'No family members added yet.'}</p>}
      </section>)}
    </>}
    <p className="flex items-start gap-2 text-xs text-muted-foreground"><LockKeyhole className="size-4 shrink-0" />Family financial totals stay private. Adding a family member or advisor does not share your accounts.</p>
    {!store.demo && addAdvisor && <AddFamilyOfficeMemberDialog open={addAdvisor} onOpenChange={setAddAdvisor} onMemberAdded={() => { void family.refresh() }} />}
  </div>
}