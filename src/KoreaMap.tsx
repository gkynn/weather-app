import { useEffect, useRef, useState } from 'react'
import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './KoreaMap.css'

type KoreaMapProps = {
  onSelectLocation: (latitude: number, longitude: number) => void
  onClose: () => void
}

export default function KoreaMap({ onSelectLocation, onClose }: KoreaMapProps) {
  const mapElement = useRef<HTMLDivElement>(null)
  const onSelectLocationRef = useRef(onSelectLocation)
  const [selectedCoordinates, setSelectedCoordinates] = useState('')

  useEffect(() => {
    onSelectLocationRef.current = onSelectLocation
  }, [onSelectLocation])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    if (!mapElement.current) return

    const map = L.map(mapElement.current, {
      center: [36.5, 127.8],
      zoom: 7,
      scrollWheelZoom: true,
      zoomControl: true,
      maxBounds: [[32.8, 123.5], [39.8, 132.5]],
      maxBoundsViscosity: 0.9,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)

    const marker = L.circleMarker([36.5, 127.8], {
      radius: 9,
      color: '#ffffff',
      weight: 3,
      fillColor: '#3478c8',
      fillOpacity: 1,
    })

    map.on('click', (event) => {
      const { lat, lng } = event.latlng
      marker.setLatLng(event.latlng).addTo(map)
      setSelectedCoordinates(`${lat.toFixed(4)}, ${lng.toFixed(4)}`)
      onSelectLocationRef.current(lat, lng)
    })

    return () => {
      map.off()
      map.remove()
    }
  }, [])

  return (
    <div
      className="map-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="map-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-title"
      >
        <div className="map-dialog-heading">
          <div>
            <p className="map-eyebrow">OPENSTREETMAP</p>
            <h2 id="map-title">지도에서 위치 선택</h2>
          </div>
          <button
            type="button"
            className="map-close-button"
            aria-label="지도 닫기"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className="korea-map" ref={mapElement} />
        <p className="map-status" aria-live="polite">
          {selectedCoordinates
            ? `선택한 위치: ${selectedCoordinates} · 날씨 예보가 앱에 반영됩니다.`
            : '지도를 클릭해 날씨를 확인할 위치를 선택하세요.'}
        </p>
      </section>
    </div>
  )
}
