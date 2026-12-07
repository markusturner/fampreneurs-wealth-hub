import { DEMO_GOVERNANCE, DEMO_FAMILY_MEMBERS } from '@/lib/dfo-demo'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ConstitutionNav } from '@/components/governance/ConstitutionNav'

export function OfficeGovernanceDemo() {
  const data = DEMO_GOVERNANCE
  const detail = (title: string, text: string) => (
    <Card key={title}><CardHeader><CardTitle>{title}</CardTitle></CardHeader><CardContent><p className="text-sm leading-relaxed">{text}</p></CardContent></Card>
  )
  return <div className="constitution-page max-w-6xl mx-auto space-y-8">
    <header className="border-b border-border pb-6 space-y-2">
      <h2 className="text-2xl font-semibold">{data.constitutionName}</h2>
      <p className="text-sm text-muted-foreground">Established {data.constitutionDate} · Sample data</p>
    </header>
    <div className="lg:grid lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-8">
      <ConstitutionNav hideActions />
      <div className="min-w-0 space-y-10">
        <section id="const-identity" className="scroll-mt-20 space-y-4">
          <h3 className="text-lg font-semibold border-b border-border pb-3">Identity & core documents</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {detail('Vision', data.visionStatement)}
            {detail('Mission', data.missionStatement)}
            <Card><CardHeader><CardTitle>Core values</CardTitle></CardHeader><CardContent><ul className="flex flex-wrap gap-2">{data.coreValues.map(value => <li key={value} className="bg-secondary/15 rounded-md px-3 py-1 text-sm">{value}</li>)}</ul></CardContent></Card>
            {detail('Wealth philosophy', data.wealthPhilosophy)}
          </div>
          {detail('Founding story', data.foundingStory)}
          <ol className="border-l border-accent/30 pl-5 space-y-4">{data.legacyMilestones.map(m => <li key={m.year} className="text-sm"><span className="font-semibold mr-3">{m.year}</span><span className="text-muted-foreground leading-relaxed">{m.note}</span></li>)}</ol>
        </section>
        <section id="const-governance" className="scroll-mt-20 space-y-4">
          <h3 className="text-lg font-semibold border-b border-border pb-3">Governance & authority</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {detail('Voting threshold', `${data.quorumPercentage}% of votes are needed to pass.`)}
            {detail('Ownership & eligibility', data.ownershipEligibility)}
          </div>
          <div id="const-branches" className="scroll-mt-20 space-y-4">
            <h4 className="font-semibold">Three branches</h4>
            <div className="grid gap-4 sm:grid-cols-2">{[
              ['Family Council', 'Carries out policies and runs day-to-day.'],
              ['Council of Elders', 'Gives wisdom and settles disagreements.'],
              ['Family Assembly', 'Creates policies, approves budgets and votes.'],
            ].map(([title, text]) => detail(title, `${text} Meets quarterly.`))}</div>
          </div>
        </section>
        <section id="const-legacy" className="scroll-mt-20 space-y-4">
          <h3 className="text-lg font-semibold border-b border-border pb-3">Legacy & development</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {detail('Participation', data.participationGuidelines)}
            {detail('Philanthropy', data.philanthropyThesis)}
            {detail('Grantmaking', data.grantmakingPolicy)}
          </div>
        </section>
        <section id="const-education" className="scroll-mt-20 space-y-4">
          <h3 className="text-lg font-semibold border-b border-border pb-3">Family education</h3>
          {detail('Education', data.educationOverview)}
          <h4 className="font-semibold pt-3">Family members</h4>
          <div className="divide-y divide-border">{DEMO_FAMILY_MEMBERS.map(person => <div key={person.id} className="py-4 space-y-1"><p className="text-sm font-medium">{person.full_name}</p><p className="text-sm text-muted-foreground">{person.family_position} · {person.trust_positions?.join(', ')}</p></div>)}</div>
        </section>
      </div>
    </div>
  </div>
}
