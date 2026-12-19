export interface Miss { question: string; given: string; expected: string }
/** Leading/trailing whitespace is ignored; nothing else is normalised. */
export const isCorrect = (given: string, expected: string): boolean => given.trim() === expected.trim()
