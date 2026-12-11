import { useId, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { applyTutorialPace } from '@/lib/tutorial-playback'
import { TutorialDisclosure } from './TutorialDisclosure'
import { TutorialSpeed } from './TutorialSpeed'
import { tutorialLessons, type TutorialTopic } from './tutorial-catalog'
import { tutorialMedia } from './tutorial-media'

export function PageTutorial({ topic, compact = false }: { topic: TutorialTopic; compact?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const heading = useId()
  const [failed, setFailed] = useState(false)
  const lesson = tutorialLessons[topic]
  const media = tutorialMedia[topic]
  if (!media) return null
  return <TutorialDisclosure title={`${lesson.title} tutorial`} initiallyOpen={false}>
    <section aria-labelledby={heading} className="p-4">
      <div className={`grid items-center gap-4 ${compact ? 'sm:grid-cols-[220px_minmax(0,1fr)]' : 'sm:grid-cols-[280px_minmax(0,1fr)]'}`}>
        <video ref={video} src={media.video} poster={media.poster} controls playsInline preload="none" aria-label={`${lesson.title} tutorial narrated by Markus`} className="aspect-video w-full rounded-xl bg-primary" onLoadedMetadata={() => {
          if (video.current) applyTutorialPace(video.current, Number(video.current.dataset.tutorialSpeed || 1))
        }} onError={() => setFailed(true)}>
          <track kind="captions" src={media.captions} srcLang="en" label="English" />
          Your browser does not support video playback.
        </video>
        <div className="min-w-0">
          <h2 id={heading} className="text-base font-semibold text-foreground">Get started with {lesson.title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">A step-by-step walkthrough narrated by Markus, at a relaxed pace. Pause whenever you need.</p>
          <TutorialSpeed video={video} defaultRate={1} />
          {failed && <div role="alert" className="mt-3">
            <p className="text-xs text-destructive">The tutorial could not load. Please try again.</p>
            <Button variant="outline" size="sm" className="mt-2 gap-2" onClick={() => { setFailed(false); video.current?.load() }}><RotateCcw className="size-3.5" />Retry video</Button>
          </div>}
          <p className="mt-3 text-[11px] text-muted-foreground">Powered by ElevenLabs</p>
        </div>
      </div>
      <details className="mt-3 border-t border-border pt-3 text-sm">
        <summary className="cursor-pointer font-medium text-foreground">Read the tutorial</summary>
        <div className="mt-3 space-y-3 text-muted-foreground">{lesson.paragraphs.map((text, index) => <p key={index}>{text}</p>)}<p>Pause here if you need more time. Try one step on this page, then come back to the tutorial whenever you need a reminder.</p></div>
      </details>
    </section>
  </TutorialDisclosure>
}
