import { useEffect } from 'react'
import { boardroomTool, type BoardroomTool } from '@/lib/boardroom-tools'

/** Sends old in-app addresses to the tool's own site, which does its own sign-in and access check. */
export default function BoardroomRedirect({ tool }: { tool: BoardroomTool }) {
  const { name, href } = boardroomTool(tool)
  useEffect(() => { window.location.replace(href) }, [href])
  return (
    <main id="main-content" className="flex min-h-dvh items-center justify-center bg-background p-6 text-center text-foreground">
      <p>Opening {name}. <a href={href} className="underline underline-offset-4">Open it now</a></p>
    </main>
  )
}
