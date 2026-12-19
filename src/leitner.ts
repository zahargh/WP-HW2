import type { AppData, Box, Card, Session } from './types'

const NEXT: Record<Box, Box> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 5 }
const DAYS: Record<Box, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 }

export const uid = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
export const intervalMs = (box: Box, minutes: boolean): number => DAYS[box] * (minutes ? 60_000 : 86_400_000)
export const isDue = (c: Card, now: number): boolean => c.dueAt <= now

export function review(card: Card, ok: boolean, now: number, minutes: boolean): Card {
  const box: Box = ok ? NEXT[card.box] : 1
  return { ...card, box, dueAt: now + intervalMs(box, minutes) }
}

export const dueCards = (cards: Card[], deckId: string, now: number): Card[] =>
  cards.filter(c => c.deckId === deckId && isDue(c, now)).sort((a, b) => a.dueAt - b.dueAt)

export function startSession(d: AppData, deckId: string, timed: boolean, now: number): Session | null {
  const queue = dueCards(d.cards, deckId, now).map(c => c.id)
  if (!queue.length) return null
  return { deckId, queue, index: 0, correct: 0, wrong: 0, timedOut: 0, changed: 0, startedAt: now, endedAt: null, timed }
}

/** Idempotent per index: a stale/duplicate call for an already-answered index is ignored. */
export function answer(d: AppData, index: number, ok: boolean, timeout: boolean, now: number): AppData {
  const s = d.session
  if (!s || s.endedAt !== null || s.index !== index) return d
  const id = s.queue[index]
  const card = d.cards.find(c => c.id === id)
  const upd = card ? review(card, ok, now, d.settings.minutes) : undefined
  const next = index + 1
  const session: Session = {
    ...s, index: next,
    correct: s.correct + (card && ok ? 1 : 0),
    wrong: s.wrong + (card && !ok ? 1 : 0),
    timedOut: s.timedOut + (card && timeout ? 1 : 0),
    changed: s.changed + (card && upd && upd.box !== card.box ? 1 : 0),
    endedAt: next >= s.queue.length ? now : null,
  }
  return { ...d, cards: upd ? d.cards.map(c => (c.id === id ? upd : c)) : d.cards, session }
}

export function endSession(d: AppData, now: number): AppData {
  const s = d.session
  return s && s.endedAt === null ? { ...d, session: { ...s, endedAt: now } } : d
}

export interface Snap { session: Session; card: Card }

/** Swaps a snapshot in (undo/redo) and returns the inverse snapshot, so redo is the undo of an undo. */
export function applySnap(d: AppData, snap: Snap): { data: AppData; inverse: Snap } | null {
  const cur = d.cards.find(c => c.id === snap.card.id)
  if (!d.session || !cur || d.session.startedAt !== snap.session.startedAt) return null
  const cards = d.cards.map(c => (c.id === cur.id ? snap.card : c))
  return { data: { ...d, session: snap.session, cards }, inverse: { session: d.session, card: cur } }
}
