import { describe, expect, test } from 'bun:test'
import { buildUnifiedActions, MAX_PRIORITY_ACTIONS } from '../src/lib/unified-actions'

describe('unified getting started and actions', () => {
  test('prioritizes introduction, apps, family office, knowledge, course and voice in that order', () => {
    const result = buildUnifiedActions({ accounts: [], transactions: [], records: [] })
    expect(result.all.slice(0, 6).map((item) => item.stepKey)).toEqual([
      'community', 'apps', 'dfo', 'knowledge', 'courses', 'voice',
    ])
    expect(result.todo.map((item) => item.stepKey)).toEqual([
      'community', 'apps', 'dfo', 'knowledge', 'courses',
    ])
    expect(result.all[1].href).toBe('https://apps.apple.com/us/app/truheirs/id6755499709')
  })

  test('promotes voice next without resetting previously completed starter steps', () => {
    const result = buildUnifiedActions({
      accounts: [], transactions: [], records: [], legacyGettingStartedDone: ['community'],
    })
    expect(result.todo.map((item) => item.stepKey)).toEqual([
      'apps', 'dfo', 'knowledge', 'courses', 'voice',
    ])
    expect(result.done.some((item) => item.id === 'gs:community')).toBe(true)
  })

  test('combines getting started and office actions into one list capped at max 5 to do first', () => {
    const res = buildUnifiedActions({
      accounts: [],
      transactions: [],
      records: [],
      doneMap: {},
      legacyGettingStartedDone: [],
    })
    expect(MAX_PRIORITY_ACTIONS).toBe(5)
    expect(res.todo.length).toBe(5)
    expect(res.badgeCount).toBe(5)
    expect(res.openTotal).toBeGreaterThan(5)
    // No duplicate office courses item when unified with getting started
    expect(res.all.some((item) => item.id === 'courses')).toBe(false)
  })

  test('moves completed items to done and promotes the next open item up to 5', () => {
    const firstRun = buildUnifiedActions({ accounts: [], transactions: [], records: [] })
    const firstId = firstRun.todo[0]!.id
    const secondRun = buildUnifiedActions({
      accounts: [],
      transactions: [],
      records: [],
      doneMap: { [firstId]: { id: firstId, title: firstRun.todo[0]!.title } },
    })
    expect(secondRun.done.some((i) => i.id === firstId)).toBe(true)
    expect(secondRun.todo.length).toBe(5)
    expect(secondRun.todo.some((i) => i.id === firstId)).toBe(false)
  })

  test('badgeCount drops to 0 when every action is completed', () => {
    const initial = buildUnifiedActions({ accounts: [], transactions: [], records: [] })
    const doneMap = Object.fromEntries(initial.all.map((i) => [i.id, { id: i.id, title: i.title }]))
    const finished = buildUnifiedActions({ accounts: [], transactions: [], records: [], doneMap })
    expect(finished.todo.length).toBe(0)
    expect(finished.badgeCount).toBe(0)
  })
})