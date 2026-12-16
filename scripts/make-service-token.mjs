// Prints a PostgREST JWT for the service_role, signed with PGRST_JWT_SECRET.
// Usage: PGRST_JWT_SECRET=... node scripts/make-service-token.mjs
import { createHmac } from 'node:crypto'
import process from 'node:process'

const secret = process.env.PGRST_JWT_SECRET
if (!secret || secret.length < 32) throw new Error('Set PGRST_JWT_SECRET (at least 32 characters)')
const part = value => Buffer.from(JSON.stringify(value)).toString('base64url')
const unsigned = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ role: 'service_role' })}`
console.log(`${unsigned}.${createHmac('sha256', secret).update(unsigned).digest('base64url')}`)
