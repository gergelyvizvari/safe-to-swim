// Prints a PostgREST JWT for the service_role, signed with PGRST_JWT_SECRET.
// Usage: PGRST_JWT_SECRET=... node scripts/make-service-token.mjs
import process from 'node:process'
import { serviceToken } from '../server/serviceToken.js'

console.log(serviceToken(process.env.PGRST_JWT_SECRET))
