import type { Dispatch, SetStateAction } from 'react'
export type Box = 1 | 2 | 3 | 4 | 5
export interface Deck { id: string; name: string }
export interface ClozeInfo { group: string; source: string; key: string }
export interface Card { id: string; deckId: string; question: string; answer: string; box: Box; dueAt: number; cloze?: ClozeInfo }
export interface Session {
  deckId: string; queue: string[]; index: number; correct: number; wrong: number
  timedOut: number; changed: number; startedAt: number; endedAt: number | null; timed: boolean
}
export interface Settings { minutes: boolean }
export interface AppData { decks: Deck[]; cards: Card[]; session: Session | null; settings: Settings }
export type View = { name: 'decks' } | { name: 'deck'; id: string } | { name: 'study'; id: string } | { name: 'quiz'; id: string } | { name: 'all' } | { name: 'settings' }
export interface Props { data: AppData; setData: Dispatch<SetStateAction<AppData>>; go: (v: View) => void; now: number }
