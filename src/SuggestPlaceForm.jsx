import { useRef, useState } from 'react'
import { Check, MapPinPlus, Send } from 'lucide-react'
import { AppModal } from './AppModal.jsx'

const WATER_TYPES = ['coastal', 'lake', 'river', 'other']

// Reports a bathing place the catalogue is missing. It goes to the owner by email
// for a manual check; nothing is added to the map automatically.
export function SuggestPlaceForm({ initialPlace = '', language, onClose, t }) {
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const requestId = useRef(crypto.randomUUID())
  const busy = useRef(false)
  async function submit(event) {
    event.preventDefault()
    if (busy.current) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    busy.current = true
    setStatus('sending')
    setError('')
    try {
      const response = await fetch('/api/suggest-place', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, language, requestId: requestId.current }),
        signal: AbortSignal.timeout(15_000),
      })
      const result = await response.json()
      if (!response.ok || !result.ok) {
        setError(['invalid', 'rateLimit'].includes(result.error) ? result.error : 'unavailable')
        setStatus('idle')
      } else setStatus('success')
    } catch {
      setError('unavailable')
      setStatus('idle')
    } finally { busy.current = false }
  }
  const sending = status === 'sending'
  return (
    <AppModal className="contact-sheet" onClose={onClose} closeLabel={t('contact.close')} titleId="suggest-place-title">
      <div className="support-icon">{status === 'success' ? <Check size={25} /> : <MapPinPlus size={25} />}</div>
      <h2 id="suggest-place-title">{t('suggestPlace.title')}</h2>
      {status === 'success' ? <>
        <p role="status">{t('suggestPlace.success')}</p>
        <button className="install-done" type="button" onClick={onClose}>{t('contact.done')}</button>
      </> : <>
        <p>{t('suggestPlace.intro')}</p>
        <form className="contact-form" onSubmit={submit} aria-busy={sending}>
          <label htmlFor="suggest-place-name">{t('suggestPlace.place')}<input id="suggest-place-name" name="place" required minLength={2} maxLength={120} defaultValue={initialPlace} disabled={sending} /></label>
          <label htmlFor="suggest-place-locality">{t('suggestPlace.locality')}<input id="suggest-place-locality" name="locality" required minLength={2} maxLength={160} disabled={sending} /></label>
          <label htmlFor="suggest-place-type">{t('suggestPlace.waterType')}<select id="suggest-place-type" name="waterType" defaultValue="lake" disabled={sending}>
            {WATER_TYPES.map(type => <option key={type} value={type}>{t(`suggestPlace.types.${type}`)}</option>)}
          </select></label>
          <label htmlFor="suggest-place-note">{t('suggestPlace.note')}<textarea id="suggest-place-note" name="note" maxLength={2000} rows={3} disabled={sending} /></label>
          <label htmlFor="suggest-place-email">{t('suggestPlace.email')}<input id="suggest-place-email" name="email" type="email" autoComplete="email" maxLength={254} disabled={sending} /></label>
          <p className="contact-hint">{t('suggestPlace.hint')}</p>
          <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          {error && <p className="contact-error" role="alert">{t(error === 'invalid' ? 'suggestPlace.invalid' : `contact.${error}`)}</p>}
          <button className="install-done" type="submit" disabled={sending}><Send size={16} />{t(sending ? 'contact.sending' : 'suggestPlace.send')}</button>
          <p className="contact-hint">{t('suggestPlace.privacy')}</p>
        </form>
      </>}
    </AppModal>
  )
}
