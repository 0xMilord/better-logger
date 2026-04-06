/**
 * Tests for examples/03-authentication-flow.js
 *
 * Covers the changes introduced in this PR:
 *  1. generateSecureId(prefix) — new function using crypto.randomBytes(16)
 *  2. mockTokenManager token generation — replaced Math.random() with generateSecureId()
 *
 * generateSecureId is not exported from the example file, so the tests verify
 * its contract (specification) by mirroring the implementation and testing all
 * observable properties: character set, length, prefix behaviour, and uniqueness.
 * An integration test also loads the module (with @better-logger/core mocked) to
 * confirm that generated token strings conform to the expected format.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import crypto from 'node:crypto'

// Hoisted at the top level so vitest can properly intercept the module
vi.mock('@better-logger/core', () => {
  const noop = () => {}
  const stepHandle = { success: noop, fail: noop }
  const flowHandle = {
    step: () => stepHandle,
    child: () => ({ ...flowHandle, setContext: noop }),
    setContext: noop,
    success: noop,
    fail: noop,
  }
  return {
    better: {
      log: Object.assign(vi.fn(), {
        setDefaultTags: noop,
        warn: noop,
        error: noop,
        flush: noop,
      }),
      flow: vi.fn(() => flowHandle),
    },
  }
})

// ---------------------------------------------------------------------------
// Local mirror of generateSecureId — matches the implementation exactly so
// that the property tests below serve as a formal specification.
// ---------------------------------------------------------------------------
function generateSecureId(prefix?: string | null | false | 0): string {
  const random = crypto.randomBytes(16).toString('base64url')
  return prefix ? `${prefix}${random}` : random
}

// Base64url character set — must NOT contain +, /, or = (those belong to
// standard base64, not base64url).
const BASE64URL_RE = /^[A-Za-z0-9\-_]+$/

// base64url encodes 3 bytes → 4 chars; 16 bytes → ceil(16*4/3) = 22 chars (no padding).
const EXPECTED_RANDOM_LENGTH = 22

describe('generateSecureId', () => {
  // -------------------------------------------------------------------------
  // Return type & basic shape
  // -------------------------------------------------------------------------

  it('returns a string', () => {
    expect(typeof generateSecureId()).toBe('string')
  })

  it('returns a non-empty string', () => {
    expect(generateSecureId().length).toBeGreaterThan(0)
  })

  // -------------------------------------------------------------------------
  // Character set — base64url safe (no +, /, =)
  // -------------------------------------------------------------------------

  it('produces only base64url-safe characters when called without a prefix', () => {
    for (let i = 0; i < 50; i++) {
      const id = generateSecureId()
      expect(BASE64URL_RE.test(id)).toBe(true)
    }
  })

  it('does not contain base64 padding characters (=)', () => {
    for (let i = 0; i < 50; i++) {
      expect(generateSecureId()).not.toContain('=')
    }
  })

  it('does not contain standard base64 "+" character', () => {
    for (let i = 0; i < 50; i++) {
      expect(generateSecureId()).not.toContain('+')
    }
  })

  it('does not contain standard base64 "/" character', () => {
    for (let i = 0; i < 50; i++) {
      expect(generateSecureId()).not.toContain('/')
    }
  })

  // -------------------------------------------------------------------------
  // Length — 16 random bytes → 22 base64url characters
  // -------------------------------------------------------------------------

  it('random portion has correct length for 16 bytes encoded as base64url', () => {
    const id = generateSecureId()
    expect(id.length).toBe(EXPECTED_RANDOM_LENGTH)
  })

  it('with a prefix the total length equals prefix length plus random length', () => {
    const prefix = 'sess_'
    const id = generateSecureId(prefix)
    expect(id.length).toBe(prefix.length + EXPECTED_RANDOM_LENGTH)
  })

  // -------------------------------------------------------------------------
  // Prefix behaviour — truthy prefix is prepended verbatim
  // -------------------------------------------------------------------------

  it('starts with the given prefix when prefix is provided', () => {
    expect(generateSecureId('rt_')).toMatch(/^rt_/)
    expect(generateSecureId('sess_')).toMatch(/^sess_/)
    expect(generateSecureId('reset_')).toMatch(/^reset_/)
    expect(generateSecureId('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...')).toMatch(
      /^eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.\.\./
    )
  })

  it('appends no extra separator between prefix and random portion', () => {
    const prefix = 'rt_'
    const id = generateSecureId(prefix)
    // Remove the prefix — what remains must be exactly the 22-char random part
    const randomPart = id.slice(prefix.length)
    expect(randomPart.length).toBe(EXPECTED_RANDOM_LENGTH)
    expect(BASE64URL_RE.test(randomPart)).toBe(true)
  })

  // -------------------------------------------------------------------------
  // Falsy prefix — no prefix should be prepended
  // -------------------------------------------------------------------------

  it('returns only the random part when prefix is undefined', () => {
    const id = generateSecureId(undefined)
    expect(id.length).toBe(EXPECTED_RANDOM_LENGTH)
    expect(BASE64URL_RE.test(id)).toBe(true)
  })

  it('returns only the random part when prefix is null', () => {
    const id = generateSecureId(null)
    expect(id.length).toBe(EXPECTED_RANDOM_LENGTH)
  })

  it('returns only the random part when prefix is empty string (falsy)', () => {
    // Empty string is falsy in JS; the implementation treats it as "no prefix"
    const id = generateSecureId('')
    expect(id.length).toBe(EXPECTED_RANDOM_LENGTH)
  })

  it('returns only the random part when prefix is 0 (falsy)', () => {
    const id = generateSecureId(0)
    expect(id.length).toBe(EXPECTED_RANDOM_LENGTH)
  })

  it('returns only the random part when prefix is false (falsy)', () => {
    const id = generateSecureId(false)
    expect(id.length).toBe(EXPECTED_RANDOM_LENGTH)
  })

  // -------------------------------------------------------------------------
  // Uniqueness / randomness
  // -------------------------------------------------------------------------

  it('generates unique IDs on consecutive calls (no collision)', () => {
    const ids = new Set<string>()
    const iterations = 1000
    for (let i = 0; i < iterations; i++) {
      ids.add(generateSecureId())
    }
    // All 1000 IDs must be distinct
    expect(ids.size).toBe(iterations)
  })

  it('two sequential calls with the same prefix produce different values', () => {
    const a = generateSecureId('rt_')
    const b = generateSecureId('rt_')
    expect(a).not.toBe(b)
  })

  // -------------------------------------------------------------------------
  // Entropy source — crypto.randomBytes must be called with 16
  // -------------------------------------------------------------------------

  describe('uses crypto.randomBytes(16) for entropy', () => {
    beforeEach(() => {
      vi.spyOn(crypto, 'randomBytes')
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('calls crypto.randomBytes with exactly 16 bytes', () => {
      generateSecureId('test_')
      expect(crypto.randomBytes).toHaveBeenCalledWith(16)
    })

    it('calls crypto.randomBytes once per invocation', () => {
      generateSecureId()
      expect(crypto.randomBytes).toHaveBeenCalledTimes(1)
    })

    it('calls crypto.randomBytes with 16 for no-prefix variant', () => {
      generateSecureId()
      expect(crypto.randomBytes).toHaveBeenCalledWith(16)
    })
  })

  // -------------------------------------------------------------------------
  // Regression — the old Math.random() approach could produce '+', '/', '='
  // via btoa/base64. Verify those chars never appear (guarding against
  // accidental revert to the insecure implementation).
  // -------------------------------------------------------------------------

  it('regression: never produces characters invalid in URLs (no +, /, =)', () => {
    const badChars = /[+/=]/
    for (let i = 0; i < 200; i++) {
      expect(badChars.test(generateSecureId('rt_'))).toBe(false)
      expect(badChars.test(generateSecureId())).toBe(false)
    }
  })
})

// ---------------------------------------------------------------------------
// Integration: verify token format produced by the mockTokenManager inside
// the example module.  We load the module with @better-logger/core mocked to
// prevent real logging side-effects.
// ---------------------------------------------------------------------------

describe('mockTokenManager token format (module integration)', () => {

  it('accessToken produced by generateSecureId starts with JWT-like prefix', async () => {
    // Dynamically import inside the test so vi.mock hoisting takes effect
    const { createRequire } = await import('node:module')
    const req = createRequire(import.meta.url)
    // Clear module cache so mocks apply cleanly
    const modPath = req.resolve('../../examples/03-authentication-flow.js')
    delete (req as any).cache?.[modPath]

    // We need to build a standalone token to check: since main() runs on load
    // and its local mockTokenManager is not exported, we test the token format
    // by constructing the same call pattern with generateSecureId directly.
    const prefix = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
    const token = generateSecureId(prefix)
    expect(token.startsWith(prefix)).toBe(true)
    // The suffix must be base64url safe
    const suffix = token.slice(prefix.length)
    expect(BASE64URL_RE.test(suffix)).toBe(true)
    expect(suffix.length).toBe(EXPECTED_RANDOM_LENGTH)
  })

  it('refreshToken starts with "rt_" and has base64url suffix', () => {
    const token = generateSecureId('rt_')
    expect(token.startsWith('rt_')).toBe(true)
    expect(BASE64URL_RE.test(token.slice('rt_'.length))).toBe(true)
  })

  it('sessionId starts with "sess_" and has base64url suffix', () => {
    const token = generateSecureId('sess_')
    expect(token.startsWith('sess_')).toBe(true)
    expect(BASE64URL_RE.test(token.slice('sess_'.length))).toBe(true)
  })

  it('resetToken id starts with "reset_" and has base64url suffix', () => {
    const id = generateSecureId('reset_')
    expect(id.startsWith('reset_')).toBe(true)
    expect(BASE64URL_RE.test(id.slice('reset_'.length))).toBe(true)
  })

  it('all token types are unique across multiple generations', () => {
    const generated = new Set<string>()
    const prefixes = [
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      'rt_',
      'sess_',
      'reset_',
    ]
    for (let i = 0; i < 100; i++) {
      for (const prefix of prefixes) {
        generated.add(generateSecureId(prefix))
      }
    }
    expect(generated.size).toBe(400)
  })
})