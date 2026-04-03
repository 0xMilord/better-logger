import { FlowTrace } from '../core/types'

/** Contract for ID generation strategies */
export interface IdGenerator {
  generate(): string
}

/** Default ID generator — 8-char alphanumeric via Math.random */
export class RandomIdGenerator implements IdGenerator {
  generate(): string {
    return Math.random().toString(36).slice(2, 10)
  }
}
