import { DEFAULT_RULES, RULES, type Rules, type ScanResult } from './engine'
import { LIST } from './universe'

export interface SavedStock { name: string; price: number; cost: number; when: string; why: string }
export type LastScan = ScanResult & { when: number; budget: number; limit: number }
export interface FinderState {
  budget: number | ''
  limit: number | ''
  rules: Rules
  symbols: string[]
  mine: Record<string, SavedStock>
  last: LastScan | null
}

export function finderState(saved?: Partial<FinderState> | null): FinderState {
  const rules = structuredClone(DEFAULT_RULES)
  for (const { id } of RULES) if (saved?.rules?.[id]) rules[id] = { ...rules[id], ...saved.rules[id] }
  return {
    budget: saved?.budget ?? '', limit: saved?.limit ?? '', rules,
    symbols: saved?.symbols?.length ? saved.symbols : LIST.map(x => x.symbol),
    mine: saved?.mine ?? {}, last: saved?.last ?? null,
  }
}

export const nameOf = (symbol: string) => LIST.find(x => x.symbol === symbol)?.name || ''

export function parseSymbols(text: string): string[] {
  return [...new Set(text.toUpperCase().split(/[\s,]+/).filter(x => /^[A-Z][A-Z.-]{0,6}$/.test(x)))].slice(0, 300)
}
