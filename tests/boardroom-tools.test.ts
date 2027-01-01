import { describe, expect, test } from 'bun:test'
import { BOARDROOM_TOOLS, boardroomTool, endOfDayIso, localDay } from '../src/lib/boardroom-tools'

describe('Boardroom tools', () => {
  test('only the trade journal opens on its own site', () => {
    expect(BOARDROOM_TOOLS.map(tool => tool.tool)).toEqual(['trade_journal'])
    expect(boardroomTool('trade_journal').href).toBe('https://heirs-shares-boardroom.vercel.app/trade-journal')
  })
  test('an end date lasts through that whole day', () => {
    expect(localDay(new Date(endOfDayIso('2027-01-15')!))).toBe('2027-01-15')
    expect(endOfDayIso('')).toBeNull()
  })
})
