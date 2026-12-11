import { useState, type RefObject } from 'react'

import { applyTutorialPace, TUTORIAL_PLAYBACK_RATE } from '@/lib/tutorial-playback'
export { TUTORIAL_PLAYBACK_RATE } from '@/lib/tutorial-playback'

export function TutorialSpeed({ video, defaultRate = TUTORIAL_PLAYBACK_RATE }: { video: RefObject<HTMLVideoElement>; defaultRate?: number }) {
  const [speed, setSpeed] = useState(defaultRate)
  return <label className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
    Playback speed
    <select aria-label="Tutorial playback speed" value={speed} className="rounded-md border border-border bg-background px-2 py-1 text-foreground" onChange={event => {
      const next = Number(event.target.value)
      setSpeed(next)
      if (video.current) applyTutorialPace(video.current, next)
    }}>
      <option value={0.65}>Extra slow (0.65x)</option>
      <option value={0.8}>Slower (0.8x)</option>
      <option value={1}>Natural (1x)</option>
    </select>
  </label>
}
