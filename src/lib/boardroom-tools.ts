export type BoardroomTool = 'stock_finder' | 'trade_journal'

/** Both tools run on their own site with the same TruHeirs accounts and tables. */
export const BOARDROOM_TOOLS: { tool: BoardroomTool; name: string; href: string }[] = [
  { tool: 'stock_finder', name: 'AI Stock Finder', href: 'https://heirs-shares-boardroom.vercel.app/stock-finder' },
  { tool: 'trade_journal', name: 'AI Trade Journal', href: 'https://heirs-shares-boardroom.vercel.app/trade-journal' },
]

export const boardroomTool = (tool: BoardroomTool) => BOARDROOM_TOOLS.find(t => t.tool === tool)!

/** An end date covers that whole day, in the time zone of the admin who set it. */
export function endOfDayIso(day: string): string | null {
  if (!day) return null
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d, 23, 59, 59).toISOString()
}

export function localDay(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
