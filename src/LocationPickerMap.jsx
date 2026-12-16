import { clusterMapLocations, visibleMapClusters } from '../shared/mapClustering.js'
import { useUnitFormatting } from './UnitPreferencesContext.js'
import { useWeatherAlerts } from './useWeatherAlerts.js'
import { locationDisplayName } from '../shared/locationNames.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Check, Droplets, LocateFixed, MapPin, Navigation, Waves, Wind } from 'lucide-react'
import { distanceToCoastalLocation } from '../shared/locationUtils.js'
import { useCoastalConditions } from './useCoastalConditions.js'
import { formatNumber } from '../shared/safety.js'
import { classificationTone, getWaterQualityForLocation } from '../shared/waterQuality.js'

import { loadMapCatalogue, filterMapLocations } from './mapCatalogue.js'
import { catalogueRequest } from './catalogueClient.js'
import { catalogueMessages } from '../shared/catalogueMessages.js'
import { SafetyIcon } from './safetyIcons.jsx'
import NotDesignatedNotice from './NotDesignatedNotice.jsx'
import { visibleNonBathingWaters } from './nonBathingMap.js'

const EUROPE_BOUNDS = L.latLngBounds([27, -32], [71.5, 45])

function qualityToneForLocation(location) {
  const quality = getWaterQualityForLocation(location)
  return classificationTone(quality?.site.classification ?? location.classification)
}

function markerIcon(location, active) {
  const classification = qualityToneForLocation(location)
  return L.divIcon({
    className: `location-picker-map-marker ${classification} ${active ? 'is-active' : ''}`,
    html: '<span></span>',
    iconSize: [active ? 24 : 18, active ? 24 : 18],
    iconAnchor: [active ? 12 : 9, active ? 12 : 9],
  })
}

// Known waters that are not designated bathing sites get their own warning pin,
// never a quality colour, so they cannot be mistaken for a checked beach.
const nonBathingIcon = active => L.divIcon({
  className: `location-picker-map-marker not-designated ${active ? 'is-active' : ''}`,
  html: '<span>!</span>',
  iconSize: [active ? 26 : 22, active ? 26 : 22],
  iconAnchor: [active ? 13 : 11, active ? 13 : 11],
})

function NotDesignatedCard({ water, t }) {
  const host = URL.canParse(water.source) ? new URL(water.source).hostname.replace(/^www\./, '') : ''
  return (
    <div className="location-map-selection location-map-not-designated" role="status" aria-live="polite">
      <NotDesignatedNotice notices={[water]} t={t} />
      {host && <a href={water.source} target="_blank" rel="noreferrer">{t('webcam.source', { name: host })}</a>}
    </div>
  )
}

function clusterIcon(count) {
  const size = count >= 100 ? 46 : count >= 25 ? 42 : 38
  return L.divIcon({
    className: 'location-picker-map-cluster',
    html: `<span>${count}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

function MapSelectionCard({ location, selected, userPosition, onSelect, locale, t }) {
  const { getSafety, formatWindSpeed, formatTemperature } = useUnitFormatting()
  const { data, loading, error } = useCoastalConditions(location)
  const weatherAlerts = useWeatherAlerts(location, locale.split('-')[0])
  const hasLivePreview = !loading && !error && (data.source === 'live' || (location.marineModelSupported === false && data.source === 'partial'))
  const safety = hasLivePreview ? getSafety(data.current, location, t, locale, { weatherAlerts }) : null
  const qualityTone = qualityToneForLocation(location)
  const distance = userPosition
    ? distanceToCoastalLocation(userPosition.latitude, userPosition.longitude, location)
    : null

  return (
    <div className="location-map-selection" role="status" aria-live="polite">
      <div className="location-map-selection-heading">
        <span className="location-map-selection-pin"><MapPin size={18} /></span>
        <span className="location-map-selection-copy">
          <strong>{locationDisplayName(location, locale)}</strong>
          <small>
            {location.area !== location.nation ? `${location.area} · ` : ''}{location.nation}
            {Number.isFinite(distance) && <> · {t('locationPicker.distanceAway', { distance: formatNumber(distance, locale) })}</>}
          </small>
        </span>
        <span className={`location-map-safety ${safety?.level ?? 'loading'}`}>
          {safety && <SafetyIcon name={safety.icon} size={14} />}
          {loading
            ? t('locationPicker.previewLoading')
            : safety
              ? t(`decision.levels.${safety.level}`)
              : t('locationPicker.previewUnavailable')}
        </span>
      </div>

      <div className="location-map-readings" aria-label={t('locationPicker.previewAria')}>
        <span><Waves size={15} /><small>{t(location.marineModelSupported === false ? 'lake.air' : 'safety.wave')}</small><strong>{hasLivePreview ? location.marineModelSupported === false ? formatTemperature(data.current.temperature, locale) : `${formatNumber(data.current.waveHeight, locale)} m` : '—'}</strong></span>
        <span><Wind size={15} /><small>{t('safety.gusts')}</small><strong>{hasLivePreview ? formatWindSpeed(data.current.gusts, locale) : '—'}</strong></span>
        <span className={qualityTone}><Droplets size={15} /><small>{t('waterQuality.annualShort')}</small><strong>{t(`waterQuality.classes.${qualityTone}`)}</strong></span>
      </div>

      <button type="button" onClick={() => onSelect(location.id)}>
        {selected ? <Check size={14} /> : <Navigation size={14} />}
        {t(selected ? 'locationPicker.selected' : 'locationPicker.selectMapLocation')}
      </button>
    </div>
  )
}

export default function LocationPickerMap({ query = '', waterType = 'all', country = '', selectedLocation, userPosition, onSelect, locale, t }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const [activeLocationId, setActiveLocationId] = useState(selectedLocation.id)
  const [expandedLocationIds, setExpandedLocationIds] = useState([])
  const [index, setIndex] = useState({ items: [], loading: true, error: false })
  const [preview, setPreview] = useState(null)
  const [activeWaterId, setActiveWaterId] = useState(null)
  const waters = useMemo(() => visibleNonBathingWaters(query, country, waterType), [query, country, waterType])
  // null: nothing chosen yet, so a search naming one water opens its card; '' after a beach was chosen.
  const activeWater = activeWaterId === null ? (query.trim() && waters.length === 1 ? waters[0] : null) : waters.find(water => water.id === activeWaterId) ?? null
  const locations = useMemo(() => filterMapLocations(index.items, query, country, waterType), [index.items, query, country, waterType])
  const activeLocation = preview?.id === activeLocationId && locations.some(item => item.id === activeLocationId) ? preview : null
  const visibleActiveLocationId = activeLocationId
  const result = index

  useEffect(() => {
    let cancelled = false
    loadMapCatalogue().then(items => { if (!cancelled) setIndex({ items, loading: false, error: false }) })
      .catch(() => { if (!cancelled) setIndex({ items: [], loading: false, error: true }) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!activeLocationId) return
    const controller = new AbortController()
    catalogueRequest({ id: activeLocationId }, controller.signal).then(setPreview).catch(() => {})
    return () => controller.abort()
  }, [activeLocationId])

  const copy = catalogueMessages(locale.split('-')[0])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined
    const map = L.map(containerRef.current, {
      minZoom: 3,
      maxZoom: 15,
      scrollWheelZoom: true,
      zoomControl: true,
    })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)
    map.fitBounds(EUROPE_BOUNDS, { padding: [12, 12] })
    mapRef.current = map
    const resize = new ResizeObserver(() => map.invalidateSize({ pan: false }))
    resize.observe(containerRef.current)

    return () => {
      resize.disconnect()
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return undefined
    const markerLayer = L.layerGroup().addTo(map)

    let clusterZoom
    let clusters
    const renderMarkers = () => {
      markerLayer.clearLayers()
      if (clusterZoom !== map.getZoom()) {
        clusterZoom = map.getZoom()
        clusters = clusterMapLocations(map, locations, expandedLocationIds)
      }
      const groups = visibleMapClusters(map, clusters)

      groups.forEach((group) => {
        if (group.length === 1) {
          const location = group[0]
          const active = location.id === visibleActiveLocationId
          L.marker([location.latitude, location.longitude], {
            icon: markerIcon(location, active),
            keyboard: true,
            riseOnHover: true,
            title: locationDisplayName(location, locale),
            alt: locationDisplayName(location, locale),
          })
            .bindTooltip(() => { const label = document.createElement('span'); label.textContent = locationDisplayName(location, locale); return label }, { direction: 'top', sticky: true })
            .on('click', () => {
              setActiveWaterId('')
              setActiveLocationId(location.id)
              map.panTo([location.latitude, location.longitude])
            })
            .addTo(markerLayer)
          return
        }

        const bounds = L.latLngBounds(group.map((location) => [location.latitude, location.longitude]))
        const center = bounds.getCenter()
        const clusterLabel = t('locationPicker.clusterLabel', { count: group.length })
        L.marker(center, {
          icon: clusterIcon(group.length),
          keyboard: true,
          title: clusterLabel,
          alt: clusterLabel,
        })
          .bindTooltip(clusterLabel, { direction: 'top' })
          .on('click', () => {
            const targetZoom = map.getBoundsZoom(bounds, false, L.point(84, 84))
            if (targetZoom >= map.getMaxZoom()) {
              setExpandedLocationIds(group.map((location) => location.id))
            }
            map.fitBounds(bounds, { padding: [42, 42], maxZoom: map.getMaxZoom(), animate: false })
          })
          .on('add', ({ target }) => target.getElement()?.setAttribute('aria-label', clusterLabel))
          .addTo(markerLayer)
      })

      for (const water of waters) {
        L.marker([water.latitude, water.longitude], {
          icon: nonBathingIcon(water.id === activeWater?.id),
          keyboard: true,
          title: water.name,
          alt: water.name,
          zIndexOffset: 500,
        })
          .bindTooltip(() => { const label = document.createElement('span'); label.textContent = t('explorer.notDesignatedTitle', { name: water.name }); return label }, { direction: 'top', sticky: true })
          .on('click', () => {
            setActiveWaterId(water.id)
            setActiveLocationId(null)
            map.panTo([water.latitude, water.longitude])
          })
          .addTo(markerLayer)
      }
    }

    renderMarkers()
    map.on('moveend', renderMarkers)
    return () => {
      map.off('moveend', renderMarkers)
      markerLayer.remove()
    }
  }, [expandedLocationIds, locations, t, locale, visibleActiveLocationId, waters, activeWater])

  useEffect(() => {
    const points = [...locations, ...(query.trim() ? waters : [])]
    if (!points.length) return
    const target = query || country || waterType !== 'all'
      ? L.latLngBounds(points.map(item => [item.latitude, item.longitude])) : EUROPE_BOUNDS
    const map = mapRef.current
    const fit = () => map?.fitBounds(target, { padding: [32, 32], maxZoom: 12, animate: false })
    fit()
    map?.on('resize', fit)
    return () => { map?.off('resize', fit) }
  }, [locations, waters, query, waterType, country])

  const resetMap = () => {
    setExpandedLocationIds([])
    mapRef.current?.fitBounds(EUROPE_BOUNDS, { padding: [12, 12] })
  }

  return (
    <div className="location-map-view">
      <div className="location-picker-map" ref={containerRef} role="region" aria-label={t('locationPicker.mapAria')} />
      <button className="location-map-reset" type="button" onClick={resetMap}>
        <LocateFixed size={15} />{t('locationPicker.resetMap')}
      </button>
      {(result.loading || result.error) && <p className="catalogue-map-status" role="status">{result.loading ? copy.loading : copy.error}</p>}
      {activeWater ? <NotDesignatedCard water={activeWater} t={t} /> : activeLocation ? (
        <MapSelectionCard
          key={activeLocation.id}
          location={activeLocation}
          selected={activeLocation.id === selectedLocation.id}
          userPosition={userPosition}
          onSelect={onSelect}
          locale={locale}
          t={t}
        />
      ) : !result.loading && locations.length === 0 ? (
        <div className="location-map-empty">{t('locationPicker.mapEmpty')}</div>
      ) : null}
    </div>
  )
}
