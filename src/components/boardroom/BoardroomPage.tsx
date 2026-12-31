import type { ReactNode } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { SaveState } from '@/lib/autosave'
import { boardroomTool, type BoardroomTool } from '@/lib/boardroom-tools'
import { useBoardroomAccess } from '@/hooks/useToolAccess'

export function BoardroomPage({ tool, children, footer }: { tool: BoardroomTool; children: ReactNode; footer?: string }) {
  const { name } = boardroomTool(tool)
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 pb-8 sm:px-6 md:py-6">
      <Helmet><title>{`${name} | TruHeirs`}</title></Helmet>
      <h1 className="text-2xl font-bold md:text-3xl">{name}</h1>
      {children}
      {footer && <footer className="border-t border-border pt-4 text-sm text-muted-foreground">{footer}</footer>}
    </div>
  )
}

export function Loading({ label = 'Loading...' }: { label?: string }) {
  return <p role="status" className="flex items-center gap-2 py-10 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{label}</p>
}

export function LoadFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="space-y-4 p-5" role="alert">
      <p>{message}</p>
      <Button variant="secondary" onClick={onRetry}>Try again</Button>
    </Card>
  )
}

export function TextButton({ className, ...props }: ButtonProps) {
  return <Button type="button" variant="link" className={cn('h-auto min-h-9 px-0 py-1 text-foreground underline underline-offset-4 hover:text-foreground/70', className)} {...props} />
}

export function SaveStatus({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state === 'error') return (
    <p role="alert" className="flex flex-wrap items-center gap-x-3 text-sm text-destructive">
      Your last change didn&rsquo;t save. Keep this page open.
      <TextButton onClick={onRetry} className="text-destructive">Try again</TextButton>
    </p>
  )
  return <p role="status" className="min-h-5 text-sm text-muted-foreground">{state === 'saving' ? 'Saving...' : state === 'saved' ? 'Saved' : ''}</p>
}

function NoAccess({ tool }: { tool: BoardroomTool }) {
  return (
    <BoardroomPage tool={tool}>
      <Card className="max-w-xl space-y-4 p-5 sm:p-6">
        <p>{boardroomTool(tool).summary}</p>
        <p className="font-medium">You don&rsquo;t have access to this yet.</p>
        <Button asChild variant="secondary"><Link to="/contact">Contact us</Link></Button>
      </Card>
    </BoardroomPage>
  )
}

/** Shows the tool to people with access. `fallback` can offer something smaller to everyone else. */
export function ToolGate({ tool, children, fallback }: { tool: BoardroomTool; children: ReactNode; fallback?: (noAccess: ReactNode) => ReactNode }) {
  const access = useBoardroomAccess()
  if (access.data) {
    if (access.data.includes(tool)) return <>{children}</>
    const noAccess = <NoAccess tool={tool} />
    return <>{fallback ? fallback(noAccess) : noAccess}</>
  }
  return (
    <BoardroomPage tool={tool}>
      {access.isError ? <LoadFailed message="We couldn&rsquo;t check your access. Check your internet and try again." onRetry={() => { void access.refetch() }} /> : <Loading />}
    </BoardroomPage>
  )
}
