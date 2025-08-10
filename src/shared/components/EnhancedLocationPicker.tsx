import React, { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, Popup } from 'react-leaflet'
import { Icon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Search, X, Loader2, Navigation, Map, Save, HelpCircle } from 'lucide-react'
import { Location } from '../../types'
import { GeocodingService } from '../../services/geocodingService'
import { LocationTestComponent } from './LocationTestComponent'
import { toast } from 'react-hot-toast'

// Fix for default markers in react-leaflet
delete (Icon.Default.prototype as any)._getIconUrl
Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

interface EnhancedLocationPickerProps {
  value: string
  onChange: (location: string, coordinates?: Location) => void
  onSave?: (location: string, coordinates: Location) => Promise<void>
  placeholder?: string
  label?: string
  required?: boolean
  className?: string
  enableManualCoordinates?: boolean
  enableCurrentLocation?: boolean
  enableMap?: boolean
  center?: [number, number] // [lat, lng]
  zoom?: number
}

interface LocationSuggestion {
  id: string
  display_name: string
  lat: string
  lon: string
  type: string
  address?: {
    house_number?: string
    road?: string
    suburb?: string
    city?: string
    state?: string
    postcode?: string
    country?: string
  }
  completenessLevel?: string
  isHouseLevel?: boolean
  importance?: number
}

// Custom marker icon
const createCustomIcon = (color: string = '#3B82F6') => {
  return new Icon({
    iconUrl: `data:image/svg+xml;base64,${btoa(`
      <svg width="24" height="36" viewBox="0 0 24 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 0C5.373 0 0 5.373 0 12c0 10.5 12 24 12 24s12-13.5 12-24c0-6.627-5.373-12-12-12z" fill="${color}"/>
        <circle cx="12" cy="12" r="6" fill="white"/>
      </svg>
    `)}`,
    iconSize: [24, 36],
    iconAnchor: [12, 36],
    popupAnchor: [0, -36]
  })
}

// Map click handler component
const MapClickHandler: React.FC<{
  onLocationSelect: (lat: number, lng: number) => void
}> = ({ onLocationSelect }) => {
  useMapEvents({
    click: (e) => {
      onLocationSelect(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

// Draggable marker component
const DraggableMarker: React.FC<{
  position: [number, number]
  onPositionChange: (lat: number, lng: number) => void
  address?: string
}> = ({ position, onPositionChange, address }) => {
  const [isDragging, setIsDragging] = useState(false)

  const handleDragStart = () => {
    setIsDragging(true)
  }

  const handleDragEnd = (e: any) => {
    setIsDragging(false)
    const { lat, lng } = e.target.getLatLng()
    onPositionChange(lat, lng)
  }

  return (
    <Marker
      position={position}
      icon={createCustomIcon(isDragging ? '#EF4444' : '#3B82F6')}
      draggable={true}
      eventHandlers={{
        dragstart: handleDragStart,
        dragend: handleDragEnd,
      }}
    >
      <Popup>
        <div className="text-sm">
          <p className="font-medium">📍 Selected Location</p>
          {address && (
            <p className="text-gray-600 mt-1">{address}</p>
          )}
          <p className="text-xs text-gray-500 mt-1">
            {position[0].toFixed(6)}, {position[1].toFixed(6)}
          </p>
          <p className="text-xs text-blue-600 mt-1">
            Drag to adjust location
          </p>
        </div>
      </Popup>
    </Marker>
  )
}

export const EnhancedLocationPicker: React.FC<EnhancedLocationPickerProps> = ({
  value,
  onChange,
  onSave,
  placeholder = "Search for a location...",
  label,
  required = false,
  className = "",
  enableManualCoordinates = true,
  enableCurrentLocation = true,
  enableMap = true,
  center = [22.5726, 88.3639], // Default to Kolkata
  zoom = 12
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState(value)
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState<LocationSuggestion | null>(null)
  const [showManualInput, setShowManualInput] = useState(false)
  const [manualCoordinates, setManualCoordinates] = useState({ lat: '', lng: '' })
  const [isGettingCurrentLocation, setIsGettingCurrentLocation] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [mapPosition, setMapPosition] = useState<[number, number]>(center)
  const [showMap, setShowMap] = useState(enableMap)
  const [showLocationTest, setShowLocationTest] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Enhanced search with Kolkata-specific complete address detection
  const searchLocations = async (query: string) => {
    if (!query || query.length < 3) {
      setSuggestions([])
      return
    }

    setIsLoading(true)
    try {
      const locations = await GeocodingService.searchLocations(query)
      
      const apiSuggestions = locations.map((location, index) => {
        const addressComponents = GeocodingService.extractAddressComponents(location.address || '')
        const completenessLevel = GeocodingService.getAddressCompletenessLevel(location.address || '')
        const isHouseLevel = GeocodingService.isHouseLevelAddress(location.address || '')
        
        return {
          id: `api_${index}`,
          display_name: location.address || '',
          lat: location.lat.toString(),
          lon: location.lng.toString(),
          type: completenessLevel,
          address: addressComponents,
          isHouseLevel: isHouseLevel,
          completenessLevel: completenessLevel,
          importance: (location as any).importance || 0
        }
      })
      
      // Sort by completeness level first
      apiSuggestions.sort((a, b) => {
        const levelOrder = { 'complete': 5, 'house': 4, 'street': 3, 'locality': 2, 'area': 1, 'general': 0 }
        const aLevel = levelOrder[a.completenessLevel as keyof typeof levelOrder] || 0
        const bLevel = levelOrder[b.completenessLevel as keyof typeof levelOrder] || 0
        
        if (aLevel !== bLevel) return bLevel - aLevel
        return (b.importance || 0) - (a.importance || 0)
      })
      
      setSuggestions(apiSuggestions)
    } catch (error) {
      console.error('Error searching locations:', error)
      setSuggestions([])
    } finally {
      setIsLoading(false)
    }
  }

  // Get current location using enhanced GPS
  const getCurrentLocation = async () => {
    setIsGettingCurrentLocation(true)
    try {
      console.log('🔍 Starting enhanced location detection...')
      
      // Show user feedback
      toast.loading('🔍 Getting your current location...', { duration: 2000 })
      
      const location = await GeocodingService.getCurrentLocationWithConfirmation()
      
      if (location) {
        console.log('✅ Location detected successfully:', location.address)
        
        // Ensure we have a readable address, not coordinates
        let displayAddress = location.address || ''
        
        // If the address contains coordinates, try to get a better address
        if (displayAddress.includes('(') && displayAddress.includes(')')) {
          try {
            // Try to get a better address using reverse geocoding
            const betterLocation = await GeocodingService.reverseGeocode(location.lat, location.lng)
            if (betterLocation && betterLocation.address) {
              displayAddress = betterLocation.address
            }
          } catch (error) {
            console.log('Could not get better address, using fallback')
          }
        }
        
        // If still no readable address, create one based on coordinates
        if (!displayAddress || displayAddress.includes('(') || displayAddress.includes(',')) {
          const areaName = GeocodingService.getAreaNameFromCoordinates?.(location.lat, location.lng) || 'Kolkata Area'
          displayAddress = `${areaName}, Kolkata, West Bengal, India`
        }
        
        const locationSuggestion: LocationSuggestion = {
          id: 'current_location',
          display_name: displayAddress,
          lat: location.lat.toString(),
          lon: location.lng.toString(),
          type: 'current',
          address: GeocodingService.extractAddressComponents(displayAddress)
        }
        
        handleLocationSelect(locationSuggestion)
        
        // Update map position
        setMapPosition([location.lat, location.lng])
        
        // Show success message based on accuracy
        if (location.address?.includes('GPS Accuracy: ')) {
          const accuracyMatch = location.address?.match(/GPS Accuracy: (\d+)m/)
          if (accuracyMatch) {
            const accuracy = parseInt(accuracyMatch[1])
            if (accuracy <= 10) {
              toast.success('🎉 Excellent location accuracy! (< 10m)')
            } else if (accuracy <= 25) {
              toast.success('👍 Good location accuracy! (< 25m)')
            } else if (accuracy <= 50) {
              toast.success('⚠️ Fair location accuracy (< 50m) - please verify')
            } else {
              toast.success('⚠️ Basic location detected - consider manual entry for precision')
            }
          }
        } else {
          toast.success('📍 Location detected successfully!')
        }
      } else {
        console.log('❌ Location detection failed')
        toast.error('❌ Failed to get current location. Please try again or enter manually.')
        
        // Provide helpful suggestions
        toast.error('💡 Tips: Enable location services, check GPS signal, or try manual entry', { duration: 5000 })
      }
    } catch (error) {
      console.error('Error getting current location:', error)
      
      // Provide specific error messages
      if (error instanceof Error) {
        if (error.message.includes('permission')) {
          toast.error('🔒 Location permission denied. Please enable location access in browser settings.')
        } else if (error.message.includes('timeout')) {
          toast.error('⏰ Location request timed out. Please try again.')
        } else if (error.message.includes('unavailable')) {
          toast.error('📡 Location unavailable. Check internet connection and GPS signal.')
        } else {
          toast.error('❌ Location detection error. Please try again or enter manually.')
        }
      } else {
        toast.error('❌ Location detection error. Please try again or enter manually.')
      }
    } finally {
      setIsGettingCurrentLocation(false)
    }
  }

  // Handle input change with debouncing
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchTerm(value)
    setSelectedLocation(null)
    
    if (value) {
      setIsOpen(true)
      // Debounce search
      const timeoutId = setTimeout(() => searchLocations(value), 300)
      return () => clearTimeout(timeoutId)
    } else {
      setIsOpen(false)
      setSuggestions([])
    }
  }

  // Handle location selection
  const handleLocationSelect = (location: LocationSuggestion) => {
    setSelectedLocation(location)
    setSearchTerm(location.display_name)
    setIsOpen(false)
    
    // Update map position
    setMapPosition([parseFloat(location.lat), parseFloat(location.lon)])
    
    // Ensure we pass a readable address, not coordinates
    let displayAddress = location.display_name
    
    // If the display_name contains coordinates, try to create a readable address
    if (displayAddress.includes('(') && displayAddress.includes(')')) {
      const areaName = GeocodingService.getAreaNameFromCoordinates?.(parseFloat(location.lat), parseFloat(location.lon)) || 'Kolkata Area'
      displayAddress = `${areaName}, Kolkata, West Bengal, India`
    }
    
    // Call onChange with the readable address
    const coordinates: Location = {
      lat: parseFloat(location.lat),
      lng: parseFloat(location.lon),
      address: displayAddress
    }
    
    onChange(displayAddress, coordinates)
    toast.success('📍 Location selected!')
  }

  // Handle manual coordinates submission
  const handleManualCoordinatesSubmit = async () => {
    const lat = parseFloat(manualCoordinates.lat)
    const lng = parseFloat(manualCoordinates.lng)
    
    if (isNaN(lat) || isNaN(lng)) {
      toast.error('❌ Please enter valid coordinates')
      return
    }
    
    if (!GeocodingService.validateCoordinates(lat, lng)) {
      toast.error('❌ Coordinates are out of valid range')
      return
    }
    
    try {
      // Reverse geocode to get address
      const location = await GeocodingService.reverseGeocode(lat, lng)
      
      if (location && location.address) {
        const locationSuggestion: LocationSuggestion = {
          id: 'manual_coordinates',
          display_name: location.address,
          lat: location.lat.toString(),
          lon: location.lng.toString(),
          type: 'manual',
          address: GeocodingService.extractAddressComponents(location.address)
        }
        
        handleLocationSelect(locationSuggestion)
        setShowManualInput(false)
        setManualCoordinates({ lat: '', lng: '' })
      } else {
        // Create readable address from coordinates
        const areaName = GeocodingService.getAreaNameFromCoordinates?.(lat, lng) || 'Kolkata Area'
        const readableAddress = `${areaName}, Kolkata, West Bengal, India`
        
        const coordinates: Location = { lat, lng, address: readableAddress }
        onChange(readableAddress, coordinates)
        setMapPosition([lat, lng])
        setShowManualInput(false)
        setManualCoordinates({ lat: '', lng: '' })
        toast.success('📍 Manual coordinates set!')
      }
    } catch (error) {
      console.error('Error with manual coordinates:', error)
      // Create readable address from coordinates as fallback
      const areaName = GeocodingService.getAreaNameFromCoordinates?.(lat, lng) || 'Kolkata Area'
      const readableAddress = `${areaName}, Kolkata, West Bengal, India`
      
      const coordinates: Location = { lat, lng, address: readableAddress }
      onChange(readableAddress, coordinates)
      setMapPosition([lat, lng])
      setShowManualInput(false)
      setManualCoordinates({ lat: '', lng: '' })
      toast.success('📍 Manual coordinates set!')
    }
  }

  // Handle map location selection
  const handleMapLocationSelect = async (lat: number, lng: number) => {
    try {
      // Reverse geocode to get address
      const location = await GeocodingService.reverseGeocode(lat, lng)
      
      if (location && location.address) {
        const locationSuggestion: LocationSuggestion = {
          id: 'map_click',
          display_name: location.address,
          lat: location.lat.toString(),
          lon: location.lng.toString(),
          type: 'map',
          address: GeocodingService.extractAddressComponents(location.address)
        }
        
        handleLocationSelect(locationSuggestion)
      } else {
        // Create readable address from coordinates
        const areaName = GeocodingService.getAreaNameFromCoordinates?.(lat, lng) || 'Kolkata Area'
        const readableAddress = `${areaName}, Kolkata, West Bengal, India`
        
        const coordinates: Location = { lat, lng, address: readableAddress }
        onChange(readableAddress, coordinates)
        setMapPosition([lat, lng])
        toast.success('📍 Map location selected!')
      }
    } catch (error) {
      console.error('Error with map location:', error)
      // Create readable address from coordinates as fallback
      const areaName = GeocodingService.getAreaNameFromCoordinates?.(lat, lng) || 'Kolkata Area'
      const readableAddress = `${areaName}, Kolkata, West Bengal, India`
      
      const coordinates: Location = { lat, lng, address: readableAddress }
      onChange(readableAddress, coordinates)
      setMapPosition([lat, lng])
      toast.success('📍 Map location selected!')
    }
  }

  // Handle marker drag
  const handleMarkerDrag = async (lat: number, lng: number) => {
    try {
      // Reverse geocode to get address
      const location = await GeocodingService.reverseGeocode(lat, lng)
      
      if (location && location.address) {
        onChange(location.address, location)
        toast.success('📍 Location updated!')
      } else {
        // Create readable address from coordinates
        const areaName = GeocodingService.getAreaNameFromCoordinates?.(lat, lng) || 'Kolkata Area'
        const readableAddress = `${areaName}, Kolkata, West Bengal, India`
        
        const coordinates: Location = { lat, lng, address: readableAddress }
        onChange(readableAddress, coordinates)
        toast.success('📍 Location updated!')
      }
    } catch (error) {
      console.error('Error with marker drag:', error)
      // Create readable address from coordinates as fallback
      const areaName = GeocodingService.getAreaNameFromCoordinates?.(lat, lng) || 'Kolkata Area'
      const readableAddress = `${areaName}, Kolkata, West Bengal, India`
      
      const coordinates: Location = { lat, lng, address: readableAddress }
      onChange(readableAddress, coordinates)
      toast.success('📍 Location updated!')
    }
  }

  // Save to backend
  const handleSave = async () => {
    if (!selectedLocation || !onSave) return
    
    setIsSaving(true)
    try {
      // Ensure we have a readable address
      let displayAddress = selectedLocation.display_name
      
      // If the display_name contains coordinates, create a readable address
      if (displayAddress.includes('(') && displayAddress.includes(')')) {
        const areaName = GeocodingService.getAreaNameFromCoordinates?.(parseFloat(selectedLocation.lat), parseFloat(selectedLocation.lon)) || 'Kolkata Area'
        displayAddress = `${areaName}, Kolkata, West Bengal, India`
      }
      
      const coordinates: Location = {
        lat: parseFloat(selectedLocation.lat),
        lng: parseFloat(selectedLocation.lon),
        address: displayAddress
      }
      
      await onSave(displayAddress, coordinates)
      toast.success('💾 Location saved successfully!')
    } catch (error) {
      console.error('Error saving location:', error)
      toast.error('❌ Error saving location')
    } finally {
      setIsSaving(false)
    }
  }

  // Clear selection
  const handleClear = () => {
    setSelectedLocation(null)
    setSearchTerm('')
    setSuggestions([])
    setIsOpen(false)
    onChange('')
    toast.success('🗑️ Location cleared')
  }

  // Format location name for display
  const formatLocationName = (displayName: string) => {
    const parts = displayName.split(', ')
    if (parts.length > 3) {
      return parts.slice(0, 3).join(', ') + '...'
    }
    return displayName
  }

  // Format address details
  const formatAddressDetails = (suggestion: LocationSuggestion) => {
    if (!suggestion.address) return ''
    
    const parts = []
    if (suggestion.address.house_number) parts.push(suggestion.address.house_number)
    if (suggestion.address.road) parts.push(suggestion.address.road)
    if (suggestion.address.suburb) parts.push(suggestion.address.suburb)
    if (suggestion.address.city) parts.push(suggestion.address.city)
    
    return parts.join(', ')
  }

  // Kolkata-specific quick location options
  const quickLocations = [
    { name: 'Home Address', icon: '🏠', category: 'residential' },
    { name: 'Apartment', icon: '🏢', category: 'residential' },
    { name: 'House Number', icon: '🏡', category: 'residential' },
    { name: 'Park Street', icon: '🌳', category: 'kolkata' },
    { name: 'Salt Lake', icon: '🏘️', category: 'kolkata' },
    { name: 'New Town', icon: '🏙️', category: 'kolkata' },
    { name: 'Howrah', icon: '🌉', category: 'kolkata' },
    { name: 'School', icon: '🏫', category: 'education' },
    { name: 'Office', icon: '🏢', category: 'work' },
    { name: 'Hospital', icon: '🏥', category: 'healthcare' },
    { name: 'Mall', icon: '🛍️', category: 'commercial' },
    { name: 'Airport', icon: '✈️', category: 'transport' },
    { name: 'Railway Station', icon: '🚉', category: 'transport' },
    { name: 'Bus Stand', icon: '🚌', category: 'transport' }
  ]

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Label */}
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      {/* Search Input */}
      <div className="relative" ref={dropdownRef}>
        <div className="flex items-center border border-gray-300 rounded-lg focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
          <Search className="h-5 w-5 text-gray-400 ml-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={handleInputChange}
            placeholder={placeholder}
            className="flex-1 px-3 py-2 border-0 focus:ring-0 focus:outline-none"
            required={required}
          />
          {selectedLocation && (
            <button
              onClick={handleClear}
              className="p-2 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Dropdown Suggestions */}
        {isOpen && suggestions.length > 0 && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
            {suggestions.map((location) => (
              <button
                key={location.id}
                onClick={() => handleLocationSelect(location)}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
              >
                <div className="text-sm font-medium text-gray-900">
                  {formatLocationName(location.display_name)}
                  {location.completenessLevel === 'complete' && (
                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      ✅ Complete
                    </span>
                  )}
                  {location.completenessLevel === 'house' && (
                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      🏠 House Level
                    </span>
                  )}
                  {location.isHouseLevel && location.completenessLevel !== 'complete' && location.completenessLevel !== 'house' && (
                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      📍 Specific
                    </span>
                  )}
                </div>
                {location.address && (
                  <div className="text-xs text-gray-500 mt-1">
                    {formatAddressDetails(location)}
                  </div>
                )}
                <div className="text-xs text-blue-600 mt-1">
                  <span className="capitalize">{location.completenessLevel}</span> • {location.lat}, {location.lon}
                  {location.importance && location.importance > 0 && (
                    <span className="ml-2 text-gray-500">
                      Quality: {Math.round(location.importance * 100)}%
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg p-4">
            <div className="flex items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              <span className="ml-2 text-sm text-gray-600">Searching locations...</span>
            </div>
          </div>
        )}
      </div>

      {/* Quick Options */}
      {!searchTerm && !selectedLocation && (
        <div className="space-y-3">
          <p className="text-xs text-gray-500">Quick options:</p>
          
          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            {enableCurrentLocation && (
              <div className="flex space-x-2">
                <button
                  onClick={getCurrentLocation}
                  disabled={isGettingCurrentLocation}
                  className={`flex items-center px-3 py-1 text-xs rounded-full transition-colors ${
                    isGettingCurrentLocation 
                      ? 'bg-blue-100 text-blue-800 cursor-not-allowed' 
                      : 'bg-green-100 hover:bg-green-200 text-green-800'
                  }`}
                >
                  {isGettingCurrentLocation ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                      <span>Detecting Location...</span>
                    </>
                  ) : (
                    <>
                      <Navigation className="h-3 w-3 mr-1" />
                      <span>Use Current Location</span>
                    </>
                  )}
                </button>
                
                <button
                  onClick={() => setShowLocationTest(true)}
                  className="flex items-center px-3 py-1 text-xs bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-full transition-colors"
                  title="Test location detection"
                >
                  <HelpCircle className="h-3 w-3 mr-1" />
                  <span>Test</span>
                </button>
              </div>
            )}

            {enableManualCoordinates && (
              <button
                onClick={() => setShowManualInput(!showManualInput)}
                className="flex items-center px-3 py-1 text-xs bg-purple-100 hover:bg-purple-200 text-purple-800 rounded-full transition-colors"
              >
                <Map className="h-3 w-3 mr-1" />
                Manual Coordinates
              </button>
            )}

            <button
              onClick={() => setShowMap(!showMap)}
              className="flex items-center px-3 py-1 text-xs bg-orange-100 hover:bg-orange-200 text-orange-800 rounded-full transition-colors"
            >
              <Map className="h-3 w-3 mr-1" />
              {showMap ? 'Hide Map' : 'Show Map'}
            </button>

            {onSave && selectedLocation && (
              <button
                onClick={handleSave}
                disabled={isSaving}
                className={`flex items-center px-3 py-1 text-xs rounded-full transition-colors ${
                  isSaving 
                    ? 'bg-gray-100 text-gray-800 cursor-not-allowed' 
                    : 'bg-blue-100 hover:bg-blue-200 text-blue-800'
                }`}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin mr-1" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3 w-3 mr-1" />
                    <span>Save to Backend</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Quick Location Options */}
          <div className="flex flex-wrap gap-2">
            {quickLocations.map((location) => (
              <button
                key={location.name}
                onClick={() => setSearchTerm(location.name)}
                className={`flex items-center px-3 py-1 text-xs rounded-full transition-colors ${
                  location.category === 'kolkata' 
                    ? 'bg-orange-100 hover:bg-orange-200 text-orange-800' 
                    : 'bg-gray-100 hover:bg-gray-200'
                }`}
              >
                <span className="mr-1">{location.icon}</span>
                {location.name}
              </button>
            ))}
          </div>
          
          {/* Kolkata Area Suggestions */}
          <div>
            <p className="text-xs text-gray-500 mb-2">Popular Kolkata areas:</p>
            <div className="flex flex-wrap gap-2">
              {GeocodingService.getKolkataAreaSuggestions().slice(0, 8).map((area) => (
                <button
                  key={area}
                  onClick={() => setSearchTerm(area)}
                  className="flex items-center px-3 py-1 text-xs bg-purple-100 hover:bg-purple-200 text-purple-800 rounded-full transition-colors"
                >
                  <span className="mr-1">🏙️</span>
                  {area.split(',')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Manual Coordinates Input */}
      {showManualInput && (
        <div className="p-4 bg-gray-50 rounded-lg border">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Enter Coordinates</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                value={manualCoordinates.lat}
                onChange={(e) => setManualCoordinates(prev => ({ ...prev, lat: e.target.value }))}
                placeholder="22.5726"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                value={manualCoordinates.lng}
                onChange={(e) => setManualCoordinates(prev => ({ ...prev, lng: e.target.value }))}
                placeholder="88.3639"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleManualCoordinatesSubmit}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Set Coordinates
            </button>
            <button
              onClick={() => setShowManualInput(false)}
              className="px-4 py-2 text-sm bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Interactive Map */}
      {showMap && (
        <div className="border border-gray-300 rounded-lg overflow-hidden">
          <div className="p-3 bg-gray-50 border-b border-gray-300">
            <h4 className="text-sm font-medium text-gray-700">
              📍 Interactive Map
            </h4>
            <p className="text-xs text-gray-500 mt-1">
              Click on the map to select location • Drag the pin to adjust
            </p>
          </div>
          <div className="h-80">
            <MapContainer
              center={mapPosition}
              zoom={zoom}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {/* Map click handler */}
              <MapClickHandler onLocationSelect={handleMapLocationSelect} />
              
              {/* Draggable marker if location is selected */}
              {selectedLocation && (
                <DraggableMarker
                  position={mapPosition}
                  onPositionChange={handleMarkerDrag}
                  address={selectedLocation.display_name}
                />
              )}
            </MapContainer>
          </div>
        </div>
      )}

      {/* Selected Location Display */}
      {selectedLocation && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h4 className="text-sm font-medium text-green-800 mb-2">
                ✅ Selected Location
              </h4>
              <p className="text-sm text-green-700 mb-1">
                {selectedLocation.display_name}
              </p>
              <p className="text-xs text-green-600">
                Coordinates: {selectedLocation.lat}, {selectedLocation.lon}
              </p>
              {selectedLocation.address && (
                <div className="mt-2 text-xs text-green-600">
                  <p><strong>House:</strong> {selectedLocation.address.house_number || 'N/A'}</p>
                  <p><strong>Street:</strong> {selectedLocation.address.road || 'N/A'}</p>
                  <p><strong>Area:</strong> {selectedLocation.address.suburb || 'N/A'}</p>
                  <p><strong>City:</strong> {selectedLocation.address.city || 'N/A'}</p>
                </div>
              )}
            </div>
            <button
              onClick={handleClear}
              className="ml-2 p-1 text-green-600 hover:text-green-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Location Test Modal */}
      {showLocationTest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <LocationTestComponent
              onLocationDetected={(location) => {
                const locationSuggestion: LocationSuggestion = {
                  id: 'test_location',
                  display_name: location.address,
                  lat: location.lat.toString(),
                  lon: location.lng.toString(),
                  type: 'test',
                  address: GeocodingService.extractAddressComponents(location.address)
                }
                handleLocationSelect(locationSuggestion)
                setShowLocationTest(false)
              }}
              onClose={() => setShowLocationTest(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
} 