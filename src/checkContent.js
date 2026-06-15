const API_KEY = import.meta.env.VITE_API_KEY
const ENDPOINT =
  `https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash-lite:generateContent?key=${API_KEY}`

const PROMPT = `You are a content moderation system.

Classify content as:

SAFE
or
BLOCKED

Block:
- pornography
- NSFW
- hate speech
- violence
- scam links

Return only one word.`

const delay = (ms) => new Promise((r) => setTimeout(r, ms))

const _cache = new Map()

/**
 * @param {string} content
 * @returns {Promise<'SAFE'|'BLOCKED'>}
 * @throws {Error} on network failure or non-2xx API response after retries
 */
export async function checkContent(content) {
  if (_cache.has(content)) return _cache.get(content)

  const MAX_RETRIES = 5
  let lastError

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    if (attempt > 0) await delay(Math.min(1000 * 2 ** attempt, 16000))

    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: PROMPT },
              { text: content },
            ],
          },
        ],
        generationConfig: { temperature: 0, maxOutputTokens: 8 },
      }),
    })

    if (res.status === 429) {
      lastError = new Error('Rate limit exceeded — please wait a moment and try again.')
      continue
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      throw new Error(body?.error?.message ?? `Gemini API error ${res.status}`)
    }

    const data = await res.json()
    const verdict = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim().toUpperCase() ?? ''
    const result = verdict.startsWith('BLOCKED') ? 'BLOCKED' : 'SAFE'
    _cache.set(content, result)
    return result
  }

  throw lastError
}
