import { createHash } from 'node:crypto'

const MAX_BYTES = 24_000
const WINDOW = 10 * 60 * 1000

async function readBody(req) {
  if (Number(req.headers['content-length']) > MAX_BYTES) throw new Error('payload')
  if (req.body !== undefined) {
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body)
    if (Buffer.byteLength(raw) > MAX_BYTES) throw new Error('payload')
    return JSON.parse(raw)
  }
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += Buffer.byteLength(chunk)
    if (bytes > MAX_BYTES) throw new Error('payload')
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

// Shared by the contact form and the "suggest a missing place" form: same-site JSON
// only, per-instance throttling, a honeypot, and delivery to the owner via Resend.
export function createMailFormHandler({ kind, compose, fetchImpl = (...args) => fetch(...args), env = process.env, now = Date.now }) {
  // Best-effort per-instance throttling; deployment-wide limits belong at the edge.
  const attempts = new Map()
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store')
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return res.status(405).json({ error: 'method' })
    }
    if (req.headers['sec-fetch-site'] === 'cross-site') return res.status(403).json({ error: 'invalid' })
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return res.status(415).json({ error: 'invalid' })
    const time = now()
    for (const [key, entry] of attempts) if (entry.until <= time) attempts.delete(key)
    const ip = (env.VERCEL ? req.headers['x-vercel-forwarded-for'] : req.socket?.remoteAddress) || 'unknown'
    const entry = attempts.get(ip) || { count: 0, until: time + WINDOW }
    if (entry.count >= 5 || attempts.size >= 10_000 && !attempts.has(ip)) {
      res.setHeader('Retry-After', String(Math.ceil((entry.until - time) / 1000)))
      return res.status(429).json({ error: 'rateLimit' })
    }
    entry.count++
    attempts.set(ip, entry)
    let body
    try { body = await readBody(req) } catch { return res.status(400).json({ error: 'invalid' }) }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ error: 'invalid' })
    if (body.website) return res.status(200).json({ ok: true })
    const { requestId } = body
    const message = typeof requestId === 'string' && /^[a-f0-9-]{36}$/i.test(requestId) ? compose(body) : null
    if (!message) return res.status(400).json({ error: 'invalid' })
    if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) return res.status(503).json({ error: 'unavailable' })
    const payload = {
      from: env.RESEND_FROM_EMAIL,
      to: ['vizvari.gergely@gmail.com'],
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      subject: message.subject,
      text: message.text,
    }
    const digest = createHash('sha256').update(JSON.stringify(payload)).digest('hex')
    try {
      const response = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `${kind}/${requestId}/${digest}` },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10_000),
      })
      if (!response.ok || !(await response.json()).id) return res.status(502).json({ error: 'unavailable' })
      return res.status(200).json({ ok: true })
    } catch { return res.status(502).json({ error: 'unavailable' }) }
  }
}

export const isEmail = value => typeof value === 'string' && value.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)
export const isLine = (value, min, max) => typeof value === 'string' && value.trim().length >= min && value.length <= max && !/[\r\n\0]/.test(value)

export function createContactHandler(options = {}) {
  return createMailFormHandler({ ...options, kind: 'contact', compose: ({ name = '', email, message }) => {
    if (!(name === '' || isLine(name, 0, 100)) || !isEmail(email) ||
        typeof message !== 'string' || message.trim().length < 10 || message.length > 5000) return null
    return { replyTo: email.trim(), subject: 'Safe to Swim · New message',
      text: `Name: ${name.trim() || '(not provided)'}\nEmail: ${email.trim()}\n\n${message.trim()}` }
  } })
}

export default createContactHandler()
