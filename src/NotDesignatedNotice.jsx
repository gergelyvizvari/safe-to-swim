import { ShieldAlert } from 'lucide-react'

// Shown when a search names a known water that is not a designated bathing site.
export default function NotDesignatedNotice({ notices = [], t }) {
  if (!notices.length) return null
  return <div className="not-designated-notices">{notices.map(notice => <div key={notice.id} className="not-designated-notice" role="note">
    <ShieldAlert size={18} aria-hidden="true" />
    <p><strong>{t('explorer.notDesignatedTitle', { name: notice.name })}</strong> {t(`explorer.notDesignated.${notice.reason}`)}</p>
  </div>)}</div>
}
