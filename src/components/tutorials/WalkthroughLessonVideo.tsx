import { forwardRef } from 'react'
import video from '@/assets/videos/truheirs-walkthrough/walkthrough.mp4.asset.json'
import poster from '@/assets/videos/truheirs-walkthrough/poster.jpg.asset.json'
import captions from '@/assets/videos/truheirs-walkthrough/captions.vtt.asset.json'

export const WALKTHROUGH_VIDEO_URL = video.url

export const WalkthroughLessonVideo = forwardRef<HTMLVideoElement>(function WalkthroughLessonVideo(_, ref) {
  return (
    <div className="space-y-2">
      <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-lg">
        <video ref={ref} aria-label="TruHeirs full software walkthrough" src={video.url} poster={poster.url} controls playsInline preload="none" className="w-full h-full">
          <track kind="captions" src={captions.url} srcLang="en" label="English" />
        </video>
      </div>
      <p className="text-xs text-muted-foreground">Powered by ElevenLabs. Example screens use fictional data.</p>
    </div>
  )
})