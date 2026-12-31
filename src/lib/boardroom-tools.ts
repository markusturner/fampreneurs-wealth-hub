export type BoardroomTool = 'stock_finder' | 'trade_journal'

export const BOARDROOM_TOOLS: { tool: BoardroomTool; name: string; href: string; summary: string }[] = [
  { tool: 'stock_finder', name: 'AI Stock Finder', href: '/stock-finder', summary: 'Checks stocks against your budget and your own rules.' },
  { tool: 'trade_journal', name: 'AI Trade Journal', href: '/trade-journal', summary: 'Keeps your stock and contract trades in one place and adds up your real results.' },
]

export const boardroomTool = (tool: BoardroomTool) => BOARDROOM_TOOLS.find(t => t.tool === tool)!

const isToolPath = (path: string | null | undefined) => BOARDROOM_TOOLS.some(t => t.href === path)

/** Sign-in address for a signed-out visitor. Only the two tool pages ask to come back. */
export function signInPath(pathname: string): string {
  return isToolPath(pathname) ? `/auth?next=${encodeURIComponent(pathname)}` : '/auth'
}

/** Where to go after signing in. Anything except a known tool page falls back to the dashboard. */
export function afterSignInPath(search: string): string {
  const next = new URLSearchParams(search).get('next')
  return isToolPath(next) ? next! : '/dashboard'
}

/** An end date covers that whole day, in the time zone of the admin who set it. */
export function endOfDayIso(day: string): string | null {
  if (!day) return null
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d, 23, 59, 59).toISOString()
}

export function localDay(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
