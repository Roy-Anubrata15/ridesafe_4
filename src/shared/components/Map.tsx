import React, { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Location, School, BusRoute, Bus } from '../../types'

// Map marker types
export interface MapMarker {
  id: string
  type: 'school' | 'bus' | 'student' | 'stop'
  location: Location
  title: string
  description?: string
  color?: string
  icon?: string
}

// Route line type
export interface RouteLine {
  id: string
  type: 'route' | 'bus'
  coordinates: [number, number][]
  color: string
  width: number
  opacity: number
}

interface MapProps {
  center?: [number, number]
  zoom?: number
  markers?: MapMarker[]
  routes?: RouteLine[]
  onMarkerClick?: (marker: MapMarker) => void
  onMapClick?: (location: Location) => void
  showControls?: boolean
  className?: string
  style?: React.CSSProperties
}

const Map: React.FC<MapProps> = ({
  center = [77.2090, 28.6139], // Default to Delhi, India
  zoom = 10,
  markers = [],
  routes = [],
  onMarkerClick,
  onMapClick,
  showControls = true,
  className = '',
  style = {}
}) => {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current) return

    // Initialize MapLibre GL JS
    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        sources: {
          'osm': {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors'
          }
        },
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 22
          }
        ]
      },
      center: center,
      zoom: zoom,
      attributionControl: {}
    })

    // Add navigation controls
    if (showControls) {
      map.current.addControl(new maplibregl.NavigationControl(), 'top-right')
      map.current.addControl(new maplibregl.FullscreenControl(), 'top-right')
    }

    // Handle map load
    map.current.on('load', () => {
      setMapLoaded(true)
    })

    // Handle map click
    if (onMapClick) {
      map.current.on('click', (e) => {
        const location: Location = {
          lat: e.lngLat.lat,
          lng: e.lngLat.lng
        }
        onMapClick(location)
      })
    }

    // Cleanup
    return () => {
      if (map.current) {
        map.current.remove()
        map.current = null
      }
    }
  }, [])

  // Update markers when markers array changes
  useEffect(() => {
    if (!map.current || !mapLoaded) return

    // Remove existing markers
    const existingMarkers = document.querySelectorAll('.map-marker')
    existingMarkers.forEach(marker => marker.remove())

    // Add new markers
    markers.forEach(marker => {
      const markerElement = createMarkerElement(marker)
      
      // Create popup
      const popup = new maplibregl.Popup({
        offset: 25,
        closeButton: true,
        closeOnClick: false
      }).setHTML(`
        <div class="p-2">
          <h3 class="font-semibold text-gray-900">${marker.title}</h3>
          ${marker.description ? `<p class="text-sm text-gray-600 mt-1">${marker.description}</p>` : ''}
        </div>
      `)

      // Create MapLibre marker
      const maplibreMarker = new maplibregl.Marker({
        element: markerElement,
        anchor: 'bottom'
      })
        .setLngLat([marker.location.lng, marker.location.lat])
        .setPopup(popup)
        .addTo(map.current!)

      // Handle marker click
      if (onMarkerClick) {
        markerElement.addEventListener('click', () => {
          onMarkerClick(marker)
        })
      }
    })
  }, [markers, mapLoaded, onMarkerClick])

  // Update routes when routes array changes
  useEffect(() => {
    if (!map.current || !mapLoaded) return

    // Remove existing route layers
    const existingRouteLayers = map.current.getStyle().layers?.filter(layer => 
      layer.id.startsWith('route-')
    ) || []
    
    existingRouteLayers.forEach(layer => {
      if (map.current?.getLayer(layer.id)) {
        map.current.removeLayer(layer.id)
      }
    })

    // Remove existing route sources
    const existingRouteSources = map.current.getStyle().sources ? 
      Object.keys(map.current.getStyle().sources).filter(source => source.startsWith('route-')) : []
    
    existingRouteSources.forEach(source => {
      if (map.current?.getSource(source)) {
        map.current.removeSource(source)
      }
    })

    // Add new routes
    routes.forEach((route, index) => {
      const sourceId = `route-${route.id}`
      const layerId = `route-${route.id}`

      // Add source
      map.current!.addSource(sourceId, {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: route.coordinates
          }
        }
      })

      // Add layer
      map.current!.addLayer({
        id: layerId,
        type: 'line',
        source: sourceId,
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': route.color,
          'line-width': route.width,
          'line-opacity': route.opacity
        }
      })
    })
  }, [routes, mapLoaded])

  // Create custom marker element
  const createMarkerElement = (marker: MapMarker): HTMLElement => {
    const element = document.createElement('div')
    element.className = 'map-marker'
    element.style.cssText = `
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background-color: ${getMarkerColor(marker.type, marker.color)};
      border: 3px solid white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: bold;
      color: white;
      transition: transform 0.2s ease;
    `

    // Add icon or text
    const icon = getMarkerIcon(marker.type, marker.icon)
    if (icon) {
      element.innerHTML = icon
    } else {
      element.textContent = getMarkerText(marker.type)
    }

    // Add hover effect
    element.addEventListener('mouseenter', () => {
      element.style.transform = 'scale(1.1)'
    })
    element.addEventListener('mouseleave', () => {
      element.style.transform = 'scale(1)'
    })

    return element
  }

  // Get marker color based on type
  const getMarkerColor = (type: string, customColor?: string): string => {
    if (customColor) return customColor
    
    switch (type) {
      case 'school':
        return '#3B82F6' // Blue
      case 'bus':
        return '#10B981' // Green
      case 'student':
        return '#F59E0B' // Yellow
      case 'stop':
        return '#EF4444' // Red
      default:
        return '#6B7280' // Gray
    }
  }

  // Get marker icon
  const getMarkerIcon = (type: string, customIcon?: string): string => {
    if (customIcon) return customIcon
    
    switch (type) {
      case 'school':
        return '🏫'
      case 'bus':
        return '🚌'
      case 'student':
        return '👤'
      case 'stop':
        return '📍'
      default:
        return ''
    }
  }

  // Get marker text
  const getMarkerText = (type: string): string => {
    switch (type) {
      case 'school':
        return 'S'
      case 'bus':
        return 'B'
      case 'student':
        return 'P'
      case 'stop':
        return '•'
      default:
        return ''
    }
  }

  return (
    <div 
      ref={mapContainer} 
      className={`w-full h-full min-h-[400px] rounded-lg ${className}`}
      style={style}
    />
  )
}

export default Map
export { Map } 