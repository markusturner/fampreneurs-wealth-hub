import { useRef, useState, type ReactNode } from 'react'
import { ChevronDown, PlayCircle } from 'lucide-react'

/** Hiding a lesson pauses playback; reopening keeps its place in the video. */
export function TutorialDisclosure({ title, children, initiallyOpen = true }: { title: string; children: ReactNode; initiallyOpen?: boolean }) {
  const root = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(initiallyOpen)
  return <details ref={root} open={open} onToggle={() => {
    const expanded = !!root.current?.open
    setOpen(expanded)
    if (!expanded) root.current?.querySelectorAll('video').forEach(video => video.pause())
  }} className="mb-5 min-w-0 rounded-2xl border border-border bg-card">
    <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
      <PlayCircle className="size-4 shrink-0 text-accent" />
      <span className="min-w-0 flex-1">{title}</span>
      <span className="text-xs text-muted-foreground">{open ? 'Hide tutorial' : 'Show tutorial'}</span>
      <ChevronDown className={`size-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
    </summary>
    <div className="border-t border-border">{children}</div>
  </details>
}
