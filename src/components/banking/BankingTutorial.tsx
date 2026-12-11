import { applyTutorialPace } from '@/lib/tutorial-playback'
import { TutorialDisclosure } from '@/components/tutorials/TutorialDisclosure'
import { TutorialSpeed, TUTORIAL_PLAYBACK_RATE } from '@/components/tutorials/TutorialSpeed'
import { useRef, useState } from 'react'
import { PlayCircle, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function BankingTutorial({ videoSource, posterSource, captionsSource }: { videoSource: string; posterSource: string; captionsSource: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  return <TutorialDisclosure title="Banking tutorial"><section aria-labelledby="banking-tutorial-heading" className="overflow-hidden p-4">
    <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
      <div className="min-w-0 overflow-hidden rounded-xl bg-primary">
        <video ref={video} src={videoSource} poster={posterSource} controls playsInline preload="none" onLoadedMetadata={() => { if (video.current) { applyTutorialPace(video.current, Number(video.current.dataset.tutorialSpeed || TUTORIAL_PLAYBACK_RATE)) } }} aria-label="Banking tutorial narrated by Markus" className="aspect-video w-full" onError={() => setFailed(true)}>
          <track kind="captions" src={captionsSource} srcLang="en" label="English" />
          Your browser does not support video playback.
        </video>
      </div>
      <div className="min-w-0">
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-muted-foreground"><PlayCircle className="size-4" aria-hidden="true" />Quick tutorial</p>
        <h2 id="banking-tutorial-heading" className="text-base font-semibold text-foreground">Get started with Banking</h2>
        <p className="mt-2 text-sm text-muted-foreground">Connect accounts, review transactions, check balances, and learn how Knowledge Base gives Markus helpful context.</p>
        <p className="mt-2 text-xs text-muted-foreground">Relaxed pace. Narrated by Markus. Press play to watch.</p>
        {failed && <div role="alert" className="mt-3">
          <p className="text-xs text-destructive">The tutorial could not load. Please try again.</p>
          <Button type="button" variant="outline" size="sm" className="mt-2 gap-2" onClick={() => { setFailed(false); video.current?.load() }}><RotateCcw className="size-3.5" />Retry video</Button>
        </div>}
      </div>
    </div>
    <details className="mt-3 border-t border-border pt-3 text-sm">
      <summary className="cursor-pointer font-medium text-foreground">Read the tutorial</summary>
      <div className="mt-3 space-y-3 text-muted-foreground">
        <p>Banking helps you see your money clearly, with Accounts, Transactions, and Reconciliation in one place.</p>
        <p>Start with the blue Connect button. Under Banks, open SimpleFIN and connect your banks there. SimpleFIN has its own paid subscription, and your connection is read-only. Paste its one-time Setup Token, choose books for each account, then select Save mapping and sync.</p>
        <p>Next, open Transactions. Search for a payment, or choose To review. Select transactions, set their category, and mark them reviewed. Your category choices can teach rules for similar transactions. Always check automatic categories.</p>
        <p>In Reconciliation, enter your statement balances and compare them with your books. Account balances and categorized transactions support your Family Office dashboard and reports.</p>
        <p>Your Knowledge Base adds a different kind of value. Save notes about your family goals or bookkeeping preferences, so Markus has helpful context in chats and voice calls. You spend less time repeating yourself. Knowledge Base notes do not connect banks or change financial records.</p>
        <p>Start now. Connect your bank accounts, then review your first transactions.</p>
      </div>
    </details>
    <TutorialSpeed video={video} />
    <p className="mt-3 text-[11px] text-muted-foreground">Powered by ElevenLabs</p>
  </section></TutorialDisclosure>
}