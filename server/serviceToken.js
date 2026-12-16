import { createHmac } from 'node:crypto'

// A PostgREST JWT for the service_role, signed with the PostgREST JWT secret (HS256).
export function serviceToken(secret) {
  if (!secret || secret.length < 32) throw new Error('The PostgREST JWT secret must have at least 32 characters')
  const part = value => Buffer.from(JSON.stringify(value)).toString('base64url')
  const unsigned = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ role: 'service_role' })}`
  return `${unsigned}.${createHmac('sha256', secret).update(unsigned).digest('base64url')}`
}
