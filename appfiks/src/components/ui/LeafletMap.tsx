import React, { useEffect, useRef, useState, useCallback } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  MapPin,
  Navigation,
  Search,
  RotateCcw,
  ExternalLink,
  Loader2,
  Check,
  Compass,
  Layers,
} from 'lucide-react'

// Institutional Green (#09A46E) Pulsing DivIcon
const createCustomMarker = (isDraggable = false) => {
  return L.divIcon({
    className: 'custom-leaflet-marker-wrap',
    html: `
      <div style="position: relative; width: 42px; height: 42px; display: flex; align-items: center; justify-content: center; cursor: ${isDraggable ? 'grab' : 'pointer'};">
        <div style="position: absolute; width: 42px; height: 42px; background: rgba(9, 164, 110, 0.22); border-radius: 50%; animation: leafletPulse 2.4s ease-out infinite;"></div>
        <div style="position: relative; width: 32px; height: 32px; background: #09A46E; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 18px rgba(9, 164, 110, 0.45); border: 2.5px solid #ffffff;">
          <div style="width: 12px; height: 12px; background: #ffffff; border-radius: 50%; transform: rotate(45deg); display: flex; align-items: center; justify-content: center;">
            <div style="width: 5px; height: 5px; background: #09A46E; border-radius: 50%;"></div>
          </div>
        </div>
      </div>
      <style>
        @keyframes leafletPulse {
          0% { transform: scale(0.6); opacity: 0.9; }
          70% { transform: scale(1.4); opacity: 0.05; }
          100% { transform: scale(1.6); opacity: 0; }
        }
      </style>
    `,
    iconSize: [42, 42],
    iconAnchor: [21, 38],
    popupAnchor: [0, -36],
  })
}

export interface LeafletMapProps {
  latitude: number
  longitude: number
  zoom?: number
  title?: string
  address?: string
  operatingHours?: string
  interactive?: boolean // If true, enables marker drag & map click to pick location
  onChange?: (coords: { latitude: number; longitude: number; zoom?: number }) => void
  height?: string
  className?: string
  showSearch?: boolean
  showDirectionsBtn?: boolean
  initialSearchQuery?: string
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  latitude,
  longitude,
  zoom = 16,
  title = 'Kantor Koperasi Peduli Buruh Migran',
  address = 'Perumahan Wijaya kusuma, Jalan Melati II Blok C1 No. 44, Karangampel - Indramayu',
  operatingHours = 'Senin – Jumat: 08:30 – 16:00 WIB',
  interactive = false,
  onChange,
  height = '420px',
  className = '',
  showSearch = false,
  showDirectionsBtn = true,
  initialSearchQuery = '',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)

  // Local state for interactive search
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery)
  const [isSearching, setIsSearching] = useState(false)
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null)
  const [currentCoords, setCurrentCoords] = useState({ lat: latitude, lng: longitude })
  const [tileMode, setTileMode] = useState<'osm' | 'esri'>('osm')

  // Coordinate & Popup sync when props change from CMS / DB
  useEffect(() => {
    setCurrentCoords({ lat: latitude, lng: longitude })

    const validLat = !isNaN(latitude) && latitude !== 0 ? latitude : -6.4633
    const validLng = !isNaN(longitude) && longitude !== 0 ? longitude : 108.4527

    if (markerRef.current) {
      if (!interactive) {
        markerRef.current.setLatLng([validLat, validLng])
      }

      const googleDirUrl = `https://www.google.com/maps/dir/?api=1&destination=${validLat},${validLng}`
      const popupHtml = `
        <div style="font-family: inherit; font-size: 12px; color: #17211C; padding: 2px; max-width: 250px;">
          <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #09A46E; margin-bottom: 2px;">
            Kantor Sekretariat Resmi
          </div>
          <div style="font-size: 13px; font-weight: 800; color: #111827; margin-bottom: 4px; line-height: 1.25;">
            ${title || 'Kantor Koperasi Peduli Buruh Migran'}
          </div>
          <p style="font-size: 11px; color: #526158; line-height: 1.4; margin: 0 0 6px 0;">
            ${address || 'Perumahan Wijaya Kusuma, Karangampel - Indramayu'}
          </p>
          <div style="font-size: 10px; font-weight: 600; color: #7A857F; margin-bottom: 8px;">
            Jam Layanan: ${operatingHours}
          </div>
          <a href="${googleDirUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; justify-content: center; gap: 4px; width: 100%; padding: 6px 10px; border-radius: 8px; background: #09A46E; color: #ffffff; text-decoration: none; font-size: 11px; font-weight: 700; box-shadow: 0 2px 6px rgba(9, 164, 110, 0.25);">
            Buka Rute Navigasi
          </a>
        </div>
      `
      markerRef.current.setPopupContent(popupHtml)
    }

    if (mapInstanceRef.current && !interactive) {
      mapInstanceRef.current.setView([validLat, validLng], zoom)
    }
  }, [latitude, longitude, zoom, title, address, operatingHours, interactive])

  // Tile layer config: 100% Free, Bebas Watermark, Tanpa Butuh API Key
  const getTileConfig = (mode: 'osm' | 'esri') => {
    if (mode === 'esri') {
      return {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri &mdash; OpenStreetMap contributors',
        maxZoom: 19,
        subdomains: undefined,
      }
    }
    // Standard OpenStreetMap (100% Gratis, Tidak Ada Watermark API Key)
    return {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      subdomains: ['a', 'b', 'c'],
    }
  }

  // Initialize or re-center Map
  useEffect(() => {
    if (!mapContainerRef.current) return

    // Clean up previous map if exists
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove()
      mapInstanceRef.current = null
    }

    const defaultLat = !isNaN(latitude) && latitude !== 0 ? latitude : -6.4633
    const defaultLng = !isNaN(longitude) && longitude !== 0 ? longitude : 108.4527

    const map = L.map(mapContainerRef.current, {
      center: [defaultLat, defaultLng],
      zoom: zoom,
      scrollWheelZoom: interactive,
      zoomControl: true,
    })

    // Base Tile Layer (100% Free OpenStreetMap & ESRI World Street, Zero Watermark)
    const tileConfig = getTileConfig(tileMode)
    const tileLayer = L.tileLayer(tileConfig.url, {
      attribution: tileConfig.attribution,
      maxZoom: tileConfig.maxZoom,
      subdomains: tileConfig.subdomains || 'abc',
    })
    tileLayer.addTo(map)

    // Custom Branded Marker
    const marker = L.marker([defaultLat, defaultLng], {
      icon: createCustomMarker(interactive),
      draggable: interactive,
      title: title,
    }).addTo(map)

    // Popup Content
    const googleDirUrl = `https://www.google.com/maps/dir/?api=1&destination=${defaultLat},${defaultLng}`
    const popupHtml = `
      <div style="font-family: inherit; font-size: 12px; color: #17211C; padding: 2px; max-width: 250px;">
        <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #09A46E; margin-bottom: 2px;">
          Kantor Sekretariat Resmi
        </div>
        <div style="font-size: 13px; font-weight: 800; color: #111827; margin-bottom: 4px; line-height: 1.25;">
          ${title}
        </div>
        <p style="font-size: 11px; color: #526158; line-height: 1.4; margin: 0 0 6px 0;">
          ${address}
        </p>
        <div style="font-size: 10px; font-weight: 600; color: #7A857F; margin-bottom: 8px;">
          Jam Layanan: ${operatingHours}
        </div>
        <a href="${googleDirUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; justify-content: center; gap: 4px; width: 100%; padding: 6px 10px; border-radius: 8px; background: #09A46E; color: #ffffff; text-decoration: none; font-size: 11px; font-weight: 700; box-shadow: 0 2px 6px rgba(9, 164, 110, 0.25);">
          Buka Rute Navigasi
        </a>
      </div>
    `
    marker.bindPopup(popupHtml)

    // In display mode, open popup on desktop by default
    if (!interactive && window.innerWidth > 768) {
      marker.openPopup()
    }

    // Interactive Dragging Listener (CMS Mode)
    if (interactive && onChange) {
      marker.on('dragend', (e) => {
        const newPos = e.target.getLatLng()
        setCurrentCoords({ lat: newPos.lat, lng: newPos.lng })
        onChange({
          latitude: parseFloat(newPos.lat.toFixed(6)),
          longitude: parseFloat(newPos.lng.toFixed(6)),
          zoom: map.getZoom(),
        })
      })

      // Click anywhere on map to reposition marker
      map.on('click', (e) => {
        const { lat, lng } = e.latlng
        marker.setLatLng([lat, lng])
        map.panTo([lat, lng])
        setCurrentCoords({ lat, lng })
        onChange({
          latitude: parseFloat(lat.toFixed(6)),
          longitude: parseFloat(lng.toFixed(6)),
          zoom: map.getZoom(),
        })
      })

      // Zoom change sync
      map.on('zoomend', () => {
        onChange({
          latitude: parseFloat(marker.getLatLng().lat.toFixed(6)),
          longitude: parseFloat(marker.getLatLng().lng.toFixed(6)),
          zoom: map.getZoom(),
        })
      })
    }

    mapInstanceRef.current = map
    markerRef.current = marker

    // Invalidate map size after animation render
    const timer = setTimeout(() => {
      map.invalidateSize()
    }, 250)

    return () => {
      clearTimeout(timer)
      map.remove()
      mapInstanceRef.current = null
      markerRef.current = null
    }
  }, [tileMode, interactive])

  // Handle address geocoding via OpenStreetMap Nominatim
  const handleSearchAddress = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault()
      if (!searchQuery.trim()) return

      setIsSearching(true)
      setSearchFeedback(null)

      try {
        const queryWithCountry = searchQuery.toLowerCase().includes('indonesia')
          ? searchQuery
          : `${searchQuery}, Indramayu, Jawa Barat, Indonesia`

        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            queryWithCountry
          )}&limit=1`,
          {
            headers: {
              'Accept-Language': 'id',
            },
          }
        )
        const data = await res.json()

        if (data && data.length > 0) {
          const lat = parseFloat(data[0].lat)
          const lon = parseFloat(data[0].lon)

          if (mapInstanceRef.current && markerRef.current) {
            mapInstanceRef.current.setView([lat, lon], 16)
            markerRef.current.setLatLng([lat, lon])
            setCurrentCoords({ lat, lng: lon })

            if (onChange) {
              onChange({
                latitude: parseFloat(lat.toFixed(6)),
                longitude: parseFloat(lon.toFixed(6)),
                zoom: 16,
              })
            }
          }
          setSearchFeedback(`Lokasi ditemukan: ${data[0].display_name.slice(0, 50)}...`)
        } else {
          setSearchFeedback('Lokasi spesifik tidak ditemukan. Coba ketik nama jalan atau kecamatan.')
        }
      } catch (err) {
        console.warn('Geocoding error:', err)
        setSearchFeedback('Gagal menghubungi layanan peta geocoding.')
      } finally {
        setIsSearching(false)
      }
    },
    [searchQuery, onChange]
  )

  // Reset to default coordinates
  const handleResetDefault = () => {
    const defLat = -6.4633
    const defLng = 108.4527
    if (mapInstanceRef.current && markerRef.current) {
      mapInstanceRef.current.setView([defLat, defLng], 16)
      markerRef.current.setLatLng([defLat, defLng])
      setCurrentCoords({ lat: defLat, lng: defLng })
      if (onChange) {
        onChange({ latitude: defLat, longitude: defLng, zoom: 16 })
      }
    }
  }

  const googleDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${currentCoords.lat},${currentCoords.lng}`

  return (
    <div className={`relative overflow-hidden rounded-3xl border border-[#DCE3DE] bg-[#F7F8F5] shadow-xs ${className}`}>
      {/* ─── Top Control Toolbar (In CMS / Interactive Mode) ─── */}
      {interactive && showSearch && (
        <div className="p-3.5 bg-white border-b border-[#DCE3DE] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
          {/* Address Search Form (Gunakan div agar tidak memicu nested <form> di CMS) */}
          <div
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleSearchAddress()
              }
            }}
            className="flex-1 flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ketik nama jalan / desa / patokan lokasi..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#DCE3DE] text-xs font-medium text-[#111827] bg-[#F8FAF7] focus:outline-none focus:border-[#09A46E]"
              />
            </div>
            <button
              type="button"
              onClick={() => handleSearchAddress()}
              disabled={isSearching}
              className="px-3.5 py-2 rounded-xl bg-[#09A46E] hover:bg-[#078559] text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0 disabled:opacity-50"
            >
              {isSearching ? <Loader2 size={13} className="animate-spin" /> : <Compass size={13} />}
              <span>Cari Titik</span>
            </button>
          </div>

          {/* Quick Controls: Layer toggle & Reset */}
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setTileMode((prev) => (prev === 'osm' ? 'esri' : 'osm'))}
              className="px-2.5 py-1.5 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] hover:bg-stone-100 text-[#374151] font-semibold text-[11px] flex items-center gap-1.5 cursor-pointer"
              title="Ganti Tipe Peta (OpenStreetMap / ESRI Street Map)"
            >
              <Layers size={13} className="text-[#09A46E]" />
              <span>{tileMode === 'osm' ? 'Peta Standar' : 'Peta Jalan (ESRI)'}</span>
            </button>

            <button
              type="button"
              onClick={handleResetDefault}
              className="px-2.5 py-1.5 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] hover:bg-stone-100 text-[#374151] font-semibold text-[11px] flex items-center gap-1.5 cursor-pointer"
              title="Reset ke Lokasi Kantor Default (Karangampel)"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}

      {/* Geocoding Feedback Alert */}
      {interactive && searchFeedback && (
        <div className="px-4 py-2 bg-[#E8F7F1] border-b border-[#09A46E]/20 text-[11px] font-semibold text-[#09A46E] flex items-center gap-2">
          <Check size={13} className="shrink-0" />
          <span className="truncate">{searchFeedback}</span>
        </div>
      )}

      {/* ─── Leaflet Map DOM Element ─── */}
      <div
        ref={mapContainerRef}
        style={{ height, width: '100%' }}
        className="z-0 focus:outline-none"
      />

      {/* ─── Interactive Floating Hint (CMS Mode) ─── */}
      {interactive && (
        <div className="absolute bottom-3 left-3 z-[400] pointer-events-none">
          <div className="px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-[#DCE3DE] shadow-sm text-[11px] font-bold text-[#111827] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#09A46E] animate-pulse" />
            <span>Klik peta atau geser pin hijau untuk geser titik</span>
          </div>
        </div>
      )}

      {/* ─── Floating Directions Action Button (Landing Page Mode) ─── */}
      {!interactive && showDirectionsBtn && (
        <div className="absolute bottom-4 right-4 z-[400]">
          <a
            href={googleDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#09A46E] hover:bg-[#078559] text-white text-xs font-bold shadow-lg shadow-[#09A46E]/30 transition-all hover:scale-105 active:scale-95 cursor-pointer"
            title="Buka rute navigasi langsung di Google Maps"
          >
            <Navigation size={14} className="fill-white" />
            <span>Petunjuk Arah</span>
            <ExternalLink size={12} className="opacity-80" />
          </a>
        </div>
      )}

      {/* ─── Coordinates Display Badge ─── */}
      <div
        className={`absolute z-[400] pointer-events-none transition-all ${
          interactive && showSearch ? 'bottom-3 right-3' : 'top-3.5 right-3.5'
        }`}
      >
        <div className="px-2.5 py-1 rounded-xl bg-white/95 backdrop-blur-md border border-[#DCE3DE] shadow-xs font-mono text-[10px] sm:text-[11px] text-[#374151] font-semibold flex items-center gap-1.5">
          <MapPin size={11} className="text-[#09A46E]" />
          <span>
            {currentCoords.lat.toFixed(5)}, {currentCoords.lng.toFixed(5)}
          </span>
        </div>
      </div>
    </div>
  )
}

export default LeafletMap
