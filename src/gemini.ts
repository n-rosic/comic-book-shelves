import type { Message } from './ask'

/** Answers from Google's Gemini, straight from the browser. The free key is typed in once and stays in that browser. */
const KEY = 'gemini-key'

/** The better one first. Each has its own free amount for the day, so the other one helps when it is used up or busy. */
const MODELS = ['gemini-helium', 'gemini-4-hydrogen']

// kept here too, for a browser that doesn't let us save
let key: string | null = null
try {
  key = localStorage.getItem(KEY)
} catch {
  // the key is then asked for on every visit
}

export const geminiKey = () => key

export function setGeminiKey(next: string | null) {
  key = next
  try {
    if (next) localStorage.setItem(KEY, next)
    else localStorage.removeItem(KEY)
  } catch {
    // it works until the page closes
  }
}

/** `detail` is shown in the chat when there is no better explanation. */
const failure = (code: string, detail: string) => Object.assign(new Error(`gemini: ${code} ${detail}`), { code, detail })

/** What went wrong, from the status and the text of Google's answer. */
function codeOf(status: number, text: string) {
  if (/API_KEY|API key/.test(text) || status === 401 || status === 403) return 'bad_key'
  if (status === 429) return /PerDay/i.test(text) ? 'used_up' : 'rate_limited'
  return status >= 500 ? 'busy' : 'failed'
}

interface Part {
  text?: string
  /** true for its thinking, which is not shown */
  thought?: boolean
}

/** The words in one line of the stream. */
function wordsOf(line: string): string {
  if (!line.startsWith('data:')) return ''
  const data = JSON.parse(line.slice(5)) as { candidates?: { content?: { parts?: Part[] } }[] }
  const parts = data.candidates?.[0]?.content?.parts ?? []
  return parts.map(({ text, thought }) => (thought ? '' : (text ?? ''))).join('')
}

async function request(model: string, instructions: string, messages: Message[], signal?: AbortSignal) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key ?? '' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instructions }] },
      contents: messages.map(({ role, content }) => ({ role: role === 'user' ? 'user' : 'model', parts: [{ text: content }] })),
      generationConfig: { thinkingConfig: { thinkingLevel: 'low' } },
    }),
    signal,
  })
  if (response.ok && response.body) return response.body
  const text = await response.text()
  const status = /"status":\s*"(\w+)"/.exec(text)?.[1] ?? ''
  throw failure(codeOf(response.status, text), `${response.status} ${status}`.trim())
}

/** One try with one model. */
async function answerOf(
  model: string,
  instructions: string,
  messages: Message[],
  onText?: (part: { text: string }) => void,
  signal?: AbortSignal,
) {
  const reader = (await request(model, instructions, messages, signal)).getReader()
  const decoder = new TextDecoder()
  let rest = ''
  let text = ''
  let reason = ''
  const add = (lines: string[]) => {
    const words = lines.map(wordsOf).join('')
    reason = /"(?:finishReason|blockReason)":\s*"(\w+)"/.exec(lines.join('\n'))?.[1] ?? reason
    if (!words) return
    text += words
    onText?.({ text })
  }
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    const lines = (rest + decoder.decode(part.value, { stream: true })).split('\n')
    rest = lines.pop() ?? ''
    add(lines)
  }
  add([rest])
  if (!text.trim()) throw failure('failed', reason || 'empty')
  return { text }
}

const wait = (time: number) => new Promise((done) => setTimeout(done, time))

/** Asks the models one after the other, and once more after a pause when they were only busy. */
export async function askGemini(
  instructions: string,
  messages: Message[],
  onText?: (part: { text: string }) => void,
  signal?: AbortSignal,
): Promise<{ text: string }> {
  let last: unknown
  for (const again of [false, true]) {
    if (again) await wait(2500)
    for (const model of MODELS) {
      signal?.throwIfAborted()
      try {
        return await answerOf(model, instructions, messages, onText, signal)
      } catch (error) {
        const { code } = error as { code?: unknown }
        if (signal?.aborted || code === 'bad_key') throw error
        last = error
      }
    }
    if ((last as { code?: unknown }).code !== 'busy') break
  }
  throw last
}
