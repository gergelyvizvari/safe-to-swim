// Contact and "missing place" suggestions open the visitor's own mail app;
// nothing is sent through our servers.
export const OWNER_EMAIL = 'vizvari.gergely@gmail.com'

export function mailtoHref({ subject, body = '' }) {
  const params = [`subject=${encodeURIComponent(subject)}`]
  if (body) params.push(`body=${encodeURIComponent(body)}`)
  return `mailto:${OWNER_EMAIL}?${params.join('&')}`
}

export function suggestPlaceMailto({ place = '', t }) {
  const name = place.trim()
  const lines = [
    `${t('suggestPlace.place')}: ${name}`,
    `${t('suggestPlace.locality')}: `,
    `${t('suggestPlace.waterType')}: `,
    `${t('suggestPlace.note')}: `,
  ]
  return mailtoHref({ subject: `Safe to Swim · ${t('suggestPlace.title')}${name ? `: ${name}` : ''}`, body: `${lines.join('\n')}\n` })
}
