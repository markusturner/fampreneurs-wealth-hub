import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

export const CONSTITUTION_SECTIONS = [
  { id: 'const-identity', label: 'Identity & Documents' },
  { id: 'const-governance', label: 'Governance & Authority' },
  { id: 'const-branches', label: 'Three Branches' },
  { id: 'const-legacy', label: 'Legacy & Development' },
  { id: 'const-education', label: 'Family Education' },
  { id: 'const-actions', label: 'Quick Actions' },
]

export function ConstitutionNav({ hideActions = false }: { hideActions?: boolean }) {
  const [active, setActive] = useState(CONSTITUTION_SECTIONS[0].id)
  const sections = hideActions ? CONSTITUTION_SECTIONS.filter(section => section.id !== 'const-actions') : CONSTITUTION_SECTIONS

  useEffect(() => {
    const obs = new IntersectionObserver(
      entries => {
        const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (vis[0]) setActive(vis[0].target.id)
      },
      { rootMargin: '-15% 0px -70% 0px' }
    )
    CONSTITUTION_SECTIONS.forEach(s => { const el = document.getElementById(s.id); if (el) obs.observe(el) })
    return () => obs.disconnect()
  }, [])

  const go = (id: string) => {
    setActive(id)
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <>
      {/* Mobile: sticky pill row */}
      <nav className="lg:hidden sticky top-14 z-20 -mx-4 mb-6 bg-background/90 backdrop-blur px-4 py-2 border-b border-border">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {sections.map(s => (
            <Button variant="ghost" aria-current={active === s.id ? 'location' : undefined}
              key={s.id}
              onClick={() => go(s.id)}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${active === s.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {s.label}
            </Button>
          ))}
        </div>
      </nav>

      {/* Desktop: sticky side menu */}
      <aside className="hidden lg:block">
        <nav className="sticky top-6 space-y-1">
          <p className="px-3 pb-3 text-xs font-semibold text-muted-foreground">Contents</p>
          {sections.map(s => (
            <Button variant="ghost" aria-current={active === s.id ? 'location' : undefined}
              key={s.id}
              onClick={() => go(s.id)}
              className={`h-auto block w-full rounded-lg px-3 py-3 text-left whitespace-normal text-xs leading-5 transition-colors ${active === s.id ? 'bg-accent/10 font-medium text-foreground' : 'font-normal text-muted-foreground hover:text-foreground'}`}
            >
              {s.label}
            </Button>
          ))}
        </nav>
      </aside>
    </>
  )
}
