import { applyTutorialPace } from '@/lib/tutorial-playback'
import { TutorialDisclosure } from '@/components/tutorials/TutorialDisclosure'
import { TutorialSpeed, TUTORIAL_PLAYBACK_RATE } from '@/components/tutorials/TutorialSpeed'
import { useRef, useState } from 'react'
import { BookOpen, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'

type KnowledgeBaseTutorialProps = {
  videoSource: string
  posterSource?: string
  captionsSource?: string
}

export function KnowledgeBaseTutorial({ videoSource, posterSource, captionsSource }: KnowledgeBaseTutorialProps) {
  const video = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)

  return (
    <TutorialDisclosure title="Knowledge Base tutorial"><section aria-labelledby="knowledge-tutorial-heading" className="overflow-hidden p-4 sm:p-5">
      <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 overflow-hidden rounded-xl bg-primary">
          <video
            ref={video}
            src={videoSource}
            poster={posterSource}
            controls
            playsInline
            preload="none" onLoadedMetadata={() => { if (video.current) { applyTutorialPace(video.current, Number(video.current.dataset.tutorialSpeed || TUTORIAL_PLAYBACK_RATE)) } }}
            aria-label="Knowledge Base tutorial narrated by Markus"
            className="aspect-video w-full"
            onError={() => setFailed(true)}
          >
            {captionsSource && <track kind="captions" src={captionsSource} srcLang="en" label="English" />}
            Your browser does not support video playback.
          </video>
        </div>
        <div className="min-w-0">
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-muted-foreground"><BookOpen className="h-4 w-4" aria-hidden="true" />Quick tutorial</p>
          <h2 id="knowledge-tutorial-heading" className="font-montserrat text-base font-semibold text-foreground sm:text-lg">Make Markus work with your context</h2>
          <p className="mt-2 text-sm text-muted-foreground">Learn to add notes and files, choose a project, and use that background in your chats and voice calls.</p>
          <p className="mt-2 text-xs text-muted-foreground">Narrated by Markus. Press play to watch.</p>
          {failed && <div role="alert" className="mt-3">
            <p className="text-xs text-destructive">The tutorial could not load. Please try again.</p>
            <Button type="button" variant="outline" size="sm" className="mt-2 gap-2" onClick={() => { setFailed(false); video.current?.load() }}><RotateCcw className="h-3.5 w-3.5" />Retry video</Button>
          </div>}
        </div>
      </div>
      <details className="mt-3 border-t border-border pt-3 text-sm">
        <summary className="cursor-pointer font-medium text-foreground">Read the tutorial</summary>
        <div className="mt-3 space-y-3 text-muted-foreground">
          <p>Your Knowledge Base helps Markus understand your family and goals, so you spend less time repeating yourself.</p>
          <p>Start with a note. Add a title, write what Markus should know, and select Save note. For example, you might share a goal for your family's future.</p>
          <p>You can also choose Upload file to add useful background. Keep each file under ten megabytes.</p>
          <p>Under Use for, choose All chats for general information, or select a project for details that belong to that project.</p>
          <p>Markus can use this context in your chats and voice calls. Ask questions about your family plan or bookkeeping, then use that guidance while working in Family Estate or Books. Saving knowledge does not connect bank accounts or change your financial records.</p>
          <p>You can remove saved notes and files anytime. Memories are managed separately.</p>
          <p>Try it now. Save one helpful note, then ask Markus a question.</p>
        </div>
      </details>
      <TutorialSpeed video={video} />
      <p className="mt-3 text-[11px] text-muted-foreground">Powered by ElevenLabs</p>
    </section></TutorialDisclosure>
  )
}