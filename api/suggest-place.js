import { createMailFormHandler, isEmail, isLine } from './contact.js'

export const SUGGESTED_WATER_TYPES = ['coastal', 'lake', 'river', 'other']

// A visitor reports a bathing place the catalogue is missing. It is emailed to the
// owner for a manual check: nothing is added to the catalogue automatically.
export function createSuggestPlaceHandler(options = {}) {
  return createMailFormHandler({ ...options, kind: 'suggest-place', compose: ({ place, locality, waterType, note = '', email = '', language = '' }) => {
    if (!isLine(place, 2, 120) || !isLine(locality, 2, 160) || !SUGGESTED_WATER_TYPES.includes(waterType) ||
        typeof note !== 'string' || note.length > 2000 || !(email === '' || isEmail(email)) ||
        typeof language !== 'string' || !/^[a-z-]{0,10}$/i.test(language)) return null
    const lines = [`Place: ${place.trim()}`, `Where: ${locality.trim()}`, `Type: ${waterType}`,
      `Email: ${email.trim() || '(not provided)'}`, `Language: ${language || '(unknown)'}`]
    return { ...(email.trim() ? { replyTo: email.trim() } : {}), subject: `Safe to Swim · Missing place: ${place.trim()}`,
      text: `${lines.join('\n')}\n\n${note.trim() || '(no note)'}` }
  } })
}

export default createSuggestPlaceHandler()
