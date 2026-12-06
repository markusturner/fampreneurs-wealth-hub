import { CoachMarkusChat } from '@/components/community/CoachMarkusChat'
import { MarkusMobileTabs } from '@/components/markus/MarkusNav'
import { useAuth } from '@/contexts/AuthContext'
import { isMarkusMemberProgram } from '@/lib/markus-member'

export default function MarkusAI() {
  const { profile } = useAuth()
  const isMarkusMember = isMarkusMemberProgram(profile?.program_name)

  // One shared Markus chat, with the same history and projects used by program members.
  // Markus-only members keep their separate Voice Call page and composer tools.
  return (
    <div className="community-shell">
      <div className="community-center flex-1">
        <div className="community-message-header">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src="/lovable-uploads/f9de210b-406b-4d7d-9a44-c0e6e5114825.png" alt="" className="h-9 w-9 object-contain" />
            <div className="min-w-0">
              <h1 className="text-base font-bold">Markus AI</h1>
              <p className="text-[11px] leading-tight text-muted-foreground">Your TruHeirs guide</p>
            </div>
          </div>
        </div>
        <MarkusMobileTabs />
        <CoachMarkusChat hideVoice={isMarkusMember} tools={isMarkusMember} />
      </div>
    </div>
  )
}
