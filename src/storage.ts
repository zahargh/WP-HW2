import type { AppData, Box, Card, ClozeInfo, Deck, Session } from './types'

const KEY = 'leitner-box-v1'
export const emptyData: AppData = { decks: [], cards: [], session: null, settings: { minutes: false } }

const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isBox = (v: unknown): v is Box => v === 1 || v === 2 || v === 3 || v === 4 || v === 5
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d)

function parseCloze(v: unknown): ClozeInfo | undefined {
  return isRec(v) && isStr(v.group) && isStr(v.source) && isStr(v.key) ? { group: v.group, source: v.source, key: v.key } : undefined
}
function parseDeck(v: unknown): Deck | null {
  return isRec(v) && isStr(v.id) && isStr(v.name) && v.name.trim() ? { id: v.id, name: v.name } : null
}
function parseCard(v: unknown, deckIds: Set<string>, now: number, strict: boolean): Card | null {
  if (!isRec(v) || !isStr(v.id) || !isStr(v.deckId) || !isStr(v.question) || !isStr(v.answer)) return null
  if (!v.question.trim() || !v.answer.trim() || !deckIds.has(v.deckId)) return null
  if (strict && (!isBox(v.box) || typeof v.dueAt !== 'number' || !Number.isFinite(v.dueAt))) return null
  if (strict && v.cloze !== undefined && !parseCloze(v.cloze)) return null
  return { id: v.id, deckId: v.deckId, question: v.question, answer: v.answer, box: isBox(v.box) ? v.box : 1, dueAt: num(v.dueAt, now), cloze: parseCloze(v.cloze) }
}

/** strict=true (import): any invalid item rejects the whole file. strict=false (load): drop bad items. */
export function parseLibrary(raw: unknown, strict: boolean, now: number): { decks: Deck[]; cards: Card[] } | null {
  if (!isRec(raw) || !Array.isArray(raw.decks) || !Array.isArray(raw.cards)) return null
  const decks = raw.decks.map(parseDeck)
  if (strict && decks.includes(null)) return null
  const okDecks = decks.filter((d): d is Deck => d !== null)
  const ids = new Set(okDecks.map(d => d.id))
  if (strict && ids.size !== okDecks.length) return null
  const cards = raw.cards.map(c => parseCard(c, ids, now, strict))
  if (strict && cards.includes(null)) return null
  const seen = new Set<string>()
  const okCards = cards.filter((c): c is Card => c !== null && !seen.has(c.id) && !!seen.add(c.id))
  if (strict && okCards.length !== cards.length) return null
  return { decks: okDecks, cards: okCards }
}

function parseSession(v: unknown, cards: Card[]): Session | null {
  if (!isRec(v) || !isStr(v.deckId) || !Array.isArray(v.queue)) return null
  const ids = new Set(cards.map(c => c.id))
  const queue = v.queue.filter((x): x is string => isStr(x) && ids.has(x))
  const index = num(v.index, -1)
  if (index < 0 || index > queue.length || v.queue.length !== queue.length) return null
  const ended = typeof v.endedAt === 'number' ? v.endedAt : null
  return { deckId: v.deckId, queue, index, correct: num(v.correct, 0), wrong: num(v.wrong, 0), timedOut: num(v.timedOut, 0),
    changed: num(v.changed, 0), startedAt: num(v.startedAt, Date.now()), endedAt: ended, timed: v.timed === true }
}

export function load(): AppData {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    const lib = parseLibrary(raw, false, Date.now())
    if (!lib || !isRec(raw)) return emptyData
    const session = parseSession(raw.session, lib.cards)
    return { ...lib, session: session && lib.decks.some(d => d.id === session.deckId) ? session : null,
      settings: { minutes: isRec(raw.settings) && raw.settings.minutes === true } }
  } catch { return emptyData }
}
export function save(d: AppData): void {
  try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* quota/private mode: keep running */ }
}
export const exportJson = (d: AppData): string => JSON.stringify({ decks: d.decks, cards: d.cards }, null, 2)
export function importJson(text: string): { decks: Deck[]; cards: Card[] } | null {
  try { return parseLibrary(JSON.parse(text), true, Date.now()) } catch { return null }
}
