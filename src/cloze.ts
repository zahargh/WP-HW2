import type { Card } from './types'
import { uid } from './leitner'

const RE = /\[\[([^[\]]*)\]\]/g
export interface Blank { key: string; answer: string; question: string }

/** Returns null for invalid text (no blanks, empty blank, unclosed brackets). */
export function parseCloze(src: string): Blank[] | null {
  if (/\[\[|\]\]/.test(src.replace(RE, ''))) return null
  const answers = [...src.matchAll(RE)].map(m => m[1].trim())
  if (!answers.length || answers.some(a => !a)) return null
  const seen = new Map<string, number>()
  return answers.map((answer, i) => {
    const n = (seen.get(answer) ?? 0) + 1
    seen.set(answer, n)
    let k = -1
    const question = src.replace(RE, (_, t: string) => (++k === i ? '[...]' : t.trim()))
    return { key: `${answer}#${n}`, answer, question }
  })
}

/** Keeps box/dueAt of surviving blanks, adds new ones, drops removed ones. */
export function syncCloze(existing: Card[], src: string, deckId: string, group: string, now: number): Card[] | null {
  const blanks = parseCloze(src)
  if (!blanks) return null
  return blanks.map(b => {
    const old = existing.find(c => c.cloze?.key === b.key)
    const cloze = { group, source: src, key: b.key }
    return old
      ? { ...old, question: b.question, answer: b.answer, cloze }
      : { id: uid(), deckId, question: b.question, answer: b.answer, box: 1, dueAt: now, cloze }
  })
}
