import NotDesignatedNotice from './NotDesignatedNotice.jsx'
import { WATER_TYPES } from '../shared/waterTypes.js'
import FavouriteButton from './FavouriteButton.jsx'
import { useFavourites } from './FavouritesContext.js'
import { filterFavourites } from '../shared/favourites.js'
import { locationDisplayName } from '../shared/locationNames.js'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Check, List, LocateFixed, Map, MapPinPlus, Star, Search, Waves, X } from 'lucide-react'
import { SuggestPlaceForm } from './SuggestPlaceForm.jsx'
import { useCatalogue } from './useCatalogue.js'
import { catalogueMessages } from '../shared/catalogueMessages.js'

const MAX_SEARCH_RESULTS = 80
const LocationPickerMap = lazy(() => import('./LocationPickerMap.jsx'))

function cardTone(location) {
  return [...location.id].reduce((total, character) => total + character.charCodeAt(0), 0) % 6
}

function LocationCard({ location, selected, onSelect, t, locale, interactive = true }) {
  const Card = interactive ? 'button' : 'div'
  return (
    <div className="location-card-wrapper"><Card
      className={`location-card location-card-tone-${cardTone(location)} ${selected ? 'is-selected' : ''}${interactive ? '' : ' location-card-static'}`}
      type={interactive ? 'button' : undefined}
      onClick={interactive ? () => onSelect(location.id) : undefined}
      aria-current={selected ? 'true' : undefined}
    >
      <span className="location-card-waves" aria-hidden="true"><Waves size={76} strokeWidth={1.2} /></span>
      <span className="location-card-copy">
        <strong>{locationDisplayName(location, locale)}</strong>
        <span>{location.area !== location.nation ? `${location.area} · ` : ''}{location.nation} · {t(`lake.${location.waterType ?? 'coastal'}`)}</span>
      </span>
      {selected && <span className="location-card-selected"><Check size={14} /> {t('locationPicker.selected')}</span>}
    </Card><FavouriteButton className="location-card-favourite" location={location} locale={locale} t={t} /></div>
  )
}

export function LocationPickerScreen({ location, userPosition, onClose, onSelect, onUseCurrentLocation, locating, locationFeedback, locale, t }) {
  const { favourites, saveFailed } = useFavourites()
  const [search, setSearch] = useState('')
  const [waterType, setWaterType] = useState('all')
  const [view, setView] = useState('list')
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])
  const searchRef = useRef(null)
  const previousFocusRef = useRef(null)
  const dialogRef = useRef(null)
  const [country, setCountry] = useState('')
  const [offset, setOffset] = useState(0)
  const [suggesting, setSuggesting] = useState(false)
  // While the suggestion form is open it owns Escape and the focus trap.
  const suggestingRef = useRef(false)
  useEffect(() => { suggestingRef.current = suggesting }, [suggesting])
  const normalizedSearch = search.trim()
  const copy = catalogueMessages(locale.split('-')[0])
  const result = useCatalogue({ q: search, kind: waterType, country, offset, limit: MAX_SEARCH_RESULTS })
  const suggested = useCatalogue({ featured: true, limit: 12 })
  const savedResults = filterFavourites(favourites, { search, waterType, country })
  const nations = [...new Set([...result.nations, ...favourites.map(item => item.nation).filter(Boolean)])].sort()
  const visibleResults = result.items
  const suggestedLocations = suggested.items.filter(item => item.id !== location.id)

  useEffect(() => {
    previousFocusRef.current = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    searchRef.current?.focus()

    const handleKeyDown = (event) => {
      if (suggestingRef.current) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = [...dialogRef.current.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])')]
      const first = focusable[0]
      const last = focusable.at(-1)
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      previousFocusRef.current?.focus()
    }
  }, [])

  const selectLocation = (locationId) => {
    onSelect(locationId)
    onClose()
  }

  return (
    <div className="location-screen" role="dialog" aria-modal="true" aria-labelledby="location-screen-title" ref={dialogRef}>
      <div className="location-screen-shell">
        <header className="location-screen-header">
          <div>
            <span className="location-screen-eyebrow"><Waves size={17} /> safe<span>to</span>swim</span>
            <h1 id="location-screen-title">{t('locationPicker.title')}</h1>
            <p>{t('locationPicker.subtitle', { count: result.loading ? '…' : result.total })}</p>
          </div>
          <button className="location-screen-close" type="button" onClick={onClose} aria-label={t('locationPicker.close')}>
            <X size={23} />
          </button>
        </header>

        <div className="location-view-toggle" role="group" aria-label={t('locationPicker.viewLabel')}>
          <button className={view === 'list' ? 'is-active' : ''} type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
            <List size={16} />{t('locationPicker.listView')}
          </button>
          <button className={view === 'map' ? 'is-active' : ''} type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>
            <Map size={16} />{t('locationPicker.mapView')}
          </button>
          <button className={view === 'favourites' ? 'is-active' : ''} type="button" aria-pressed={view === 'favourites'} onClick={() => setView('favourites')}>
            <Star size={16} />{t('favourites.title')} ({favourites.length})
          </button>
        </div>

        <div className="nation-filters" role="group" aria-label={t('lake.filter')}>
          {['all', ...WATER_TYPES].map((type) => <button key={type} type="button" className={waterType === type ? 'is-active' : ''} aria-pressed={waterType === type} onClick={() => { setWaterType(type); setOffset(0) }}>{t(`lake.${type}`)}</button>)}
        </div>
        <div className="location-search-controls">
        <label className="catalogue-country"><span className="sr-only">{copy.country}</span><select value={country} onChange={event => { setCountry(event.target.value); setOffset(0) }}><option value="">{copy.country}</option>{nations.map(nation => <option key={nation} value={nation}>{nation}</option>)}</select></label>
        <div className="location-search">
          <Search size={20} aria-hidden="true" />
          <label className="sr-only" htmlFor="location-search-input">{t('locationPicker.searchLabel')}</label>
          <input
            id="location-search-input"
            ref={searchRef}
            type="search"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setOffset(0) }}
            placeholder={t('locationPicker.searchPlaceholder')}
            autoComplete="off"
          />
        </div>

        <button className="nearest-location-action" type="button" onClick={onUseCurrentLocation} disabled={locating}>
          <span><LocateFixed size={21} /></span>
          <span>
            <strong>{locating ? t('header.locating') : t('locationPicker.useLocation')}</strong>
          </span>
        </button>
        {locationFeedback && <p className="location-search-feedback" role="status">{locationFeedback}</p>}

        </div>

        <div className={`location-screen-content ${view === 'map' ? 'is-map' : ''}`}>
          {saveFailed && <p className="panel-note" role="status">{t('favourites.saveFailed')}</p>}
          {view === 'favourites' ? (
            <section aria-labelledby="favourite-locations-title">
              <div className="location-list-heading"><h2 id="favourite-locations-title">{t('favourites.title')}</h2></div>
              {savedResults.length ? <div className="location-card-grid">{savedResults.map(item => <LocationCard key={item.id} location={item} selected={item.id === location.id} onSelect={selectLocation} t={t} locale={locale} />)}</div>
                : <p className="location-empty">{t(favourites.length ? 'locationPicker.empty' : 'favourites.empty')}</p>}
            </section>
          ) : view === 'map' ? (
            <Suspense fallback={<div className="location-map-loading">{t('locationPicker.mapLoading')}</div>}>
              <LocationPickerMap
                key={location.id}
                query={search}
                waterType={waterType}
                country={country}
                selectedLocation={location}
                searchActive={Boolean(normalizedSearch) || waterType !== 'all'}
                userPosition={userPosition}
                onSelect={selectLocation}
                locale={locale}
                t={t}
              />
            </Suspense>
          ) : normalizedSearch || waterType !== 'all' || country ? (
            <section aria-labelledby="location-results-title">
              <div className="location-list-heading">
                <h2 id="location-results-title">{t('locationPicker.results', { count: result.total })}</h2>
              </div>
              {!result.loading && <NotDesignatedNotice notices={result.notices} t={t} />}
              {result.loading ? <p role="status">{copy.loading}</p> : result.error ? <p role="alert">{copy.error}</p> : visibleResults.length ? (
                <div className="location-card-grid">
                  {visibleResults.map((item) => (
                    <LocationCard key={item.id} location={item} selected={item.id === location.id} onSelect={selectLocation} t={t} locale={locale} />
                  ))}
                </div>
              ) : <p className="location-empty">{t('locationPicker.empty')}</p>}
              <div className="catalogue-pagination">
                {offset > 0 && <button type="button" onClick={() => setOffset(value => Math.max(0, value - MAX_SEARCH_RESULTS))}>{copy.previous}</button>}
                {offset + MAX_SEARCH_RESULTS < result.total && <button type="button" onClick={() => setOffset(value => value + MAX_SEARCH_RESULTS)}>{copy.more}</button>}
              </div>
              <button className="suggest-place-trigger" type="button" onClick={() => setSuggesting(true)}><MapPinPlus size={17} />{t('suggestPlace.trigger')}</button>
            </section>
          ) : (
            <>
              <section aria-labelledby="selected-location-title">
                <div className="location-list-heading"><h2 id="selected-location-title">{t('locationPicker.current')}</h2></div>
                <div className="location-card-grid location-current-grid">
                  <LocationCard location={location} selected interactive={false} t={t} locale={locale} />
                </div>
              </section>
              <section aria-labelledby="suggested-locations-title">
                <div className="location-list-heading"><h2 id="suggested-locations-title">{t('locationPicker.suggested')}</h2></div>
                <div className="location-card-grid">
                  {suggested.error && <p role="alert">{copy.error}</p>}
                  {suggested.loading && <p role="status">{copy.loading}</p>}
                  {suggestedLocations.map((item) => (
                    <LocationCard key={item.id} location={item} selected={false} onSelect={selectLocation} t={t} locale={locale} />
                  ))}
                </div>
              </section>
              <button className="suggest-place-trigger" type="button" onClick={() => setSuggesting(true)}><MapPinPlus size={17} />{t('suggestPlace.trigger')}</button>
            </>
          )}
        </div>
      </div>
      {suggesting && <SuggestPlaceForm initialPlace={normalizedSearch} language={locale.split('-')[0]} onClose={() => setSuggesting(false)} t={t} />}
    </div>
  )
}
