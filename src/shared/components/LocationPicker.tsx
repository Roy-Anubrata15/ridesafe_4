import React, { useState, useEffect, useRef } from 'react'
import { Search, MapPin, X, Loader2, Navigation, Map } from 'lucide-react'
import { Location } from '../../types'
import { GeocodingService } from '../../services/geocodingService'
import { toast } from 'react-hot-toast'

interface LocationPickerProps {
  value: string
  onChange: (location: string, coordinates?: Location) => void
  placeholder?: string
  label?: string
  required?: boolean
  className?: string
  enableManualCoordinates?: boolean
  enableCurrentLocation?: boolean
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

export const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onChange,
  placeholder = "Search for a location...",
  label,
  required = false,
  className = "",
  enableManualCoordinates = true,
  enableCurrentLocation = true
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState(value)
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState<LocationSuggestion | null>(null)
  const [showManualInput, setShowManualInput] = useState(false)
  const [manualCoordinates, setManualCoordinates] = useState({ lat: '', lng: '' })
  const [isGettingCurrentLocation, setIsGettingCurrentLocation] = useState(false)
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
      // Use the enhanced geocoding service with Kolkata-specific detection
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

  // Get current location using enhanced GPS with multiple attempts
  const getCurrentLocation = async () => {
    setIsGettingCurrentLocation(true)
    try {
      console.log('🔍 Starting enhanced location detection...')
      
      // Show user feedback
      toast.loading('🔍 Getting your current location...', { duration: 2000 })
      
      // Use the enhanced location detection with confirmation
      const location = await GeocodingService.getCurrentLocationWithConfirmation()
      
      if (location) {
        console.log('✅ Location detected successfully:', location.address)
        
        const locationSuggestion: LocationSuggestion = {
          id: 'current_location',
          display_name: location.address || '',
          lat: location.lat.toString(),
          lon: location.lng.toString(),
          type: 'current',
          address: GeocodingService.extractAddressComponents(location.address || '')
        }
        
        handleLocationSelect(locationSuggestion)
        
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

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm !== value) {
        searchLocations(searchTerm)
      }
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [searchTerm, value])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setSearchTerm(newValue)
    setIsOpen(true)
    
    if (!newValue) {
      setSuggestions([])
      setSelectedLocation(null)
      onChange('')
    }
  }

  const handleLocationSelect = (location: LocationSuggestion) => {
    setSelectedLocation(location)
    setSearchTerm(location.display_name)
    setIsOpen(false)
    setShowManualInput(false)
    
    // Pass both the display name and coordinates
    const coordinates: Location = {
      lat: parseFloat(location.lat),
      lng: parseFloat(location.lon),
      address: location.display_name
    }
    
    onChange(location.display_name, coordinates)
  }

  const handleManualCoordinatesSubmit = () => {
    const lat = parseFloat(manualCoordinates.lat)
    const lng = parseFloat(manualCoordinates.lng)
    
    if (!GeocodingService.validateCoordinates(lat, lng)) {
      alert('Please enter valid coordinates (Lat: -90 to 90, Lng: -180 to 180)')
      return
    }
    
    // Use the geocoding service for reverse geocoding
    GeocodingService.reverseGeocode(lat, lng)
      .then(location => {
        if (location) {
          const locationSuggestion: LocationSuggestion = {
            id: 'manual_coordinates',
            display_name: location.address || '',
            lat: lat.toString(),
            lon: lng.toString(),
            type: 'manual',
            address: GeocodingService.extractAddressComponents(location.address || '')
          }
          handleLocationSelect(locationSuggestion)
        } else {
          // Use coordinates as fallback
          const locationSuggestion: LocationSuggestion = {
            id: 'manual_coordinates',
            display_name: `Manual Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`,
            lat: lat.toString(),
            lon: lng.toString(),
            type: 'manual'
          }
          handleLocationSelect(locationSuggestion)
        }
      })
      .catch(error => {
        console.error('Error reverse geocoding:', error)
        // Use coordinates as fallback
        const locationSuggestion: LocationSuggestion = {
          id: 'manual_coordinates',
          display_name: `Manual Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`,
          lat: lat.toString(),
          lon: lng.toString(),
          type: 'manual'
        }
        handleLocationSelect(locationSuggestion)
      })
  }

  const handleClear = () => {
    setSearchTerm('')
    setSelectedLocation(null)
    setSuggestions([])
    setIsOpen(false)
    setShowManualInput(false)
    setManualCoordinates({ lat: '', lng: '' })
    onChange('')
  }

  const formatLocationName = (displayName: string) => {
    // Split by comma and take first 4 parts for better display
    const parts = displayName.split(', ')
    return parts.slice(0, 4).join(', ')
  }

  const formatAddressDetails = (suggestion: LocationSuggestion) => {
    const address = suggestion.address
    if (!address) return ''
    
    const parts = []
    if (address.house_number) parts.push(`House ${address.house_number}`)
    if (address.road) parts.push(address.road)
    if (address.suburb) parts.push(address.suburb)
    if (address.city) parts.push(address.city)
    if (address.state) parts.push(address.state)
    if (address.postcode) parts.push(address.postcode)
    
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
    <div className={`relative ${className}`} ref={dropdownRef}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        
        <input
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          required={required}
          className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
        
        {searchTerm && (
          <button
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3 flex items-center"
          >
            <X className="h-5 w-5 text-gray-400 hover:text-gray-600" />
          </button>
        )}
      </div>

      {/* Action Buttons */}
      <div className="mt-2 flex flex-wrap gap-2">
        {enableCurrentLocation && (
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
        )}
        
        {enableManualCoordinates && (
          <button
            onClick={() => setShowManualInput(!showManualInput)}
            className="flex items-center px-3 py-1 text-xs bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-full transition-colors"
          >
            <Map className="h-3 w-3 mr-1" />
            Manual Coordinates
          </button>
        )}
      </div>

      {/* Manual Coordinates Input */}
      {showManualInput && (
        <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Enter Coordinates</h4>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="any"
              placeholder="Latitude"
              value={manualCoordinates.lat}
              onChange={(e) => setManualCoordinates(prev => ({ ...prev, lat: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <input
              type="number"
              step="any"
              placeholder="Longitude"
              value={manualCoordinates.lng}
              onChange={(e) => setManualCoordinates(prev => ({ ...prev, lng: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <button
            onClick={handleManualCoordinatesSubmit}
            className="mt-2 w-full px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
          >
            Set Location
          </button>
        </div>
      )}

      {/* Dropdown */}
      {isOpen && (searchTerm.length >= 3 || suggestions.length > 0) && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              <span className="ml-2 text-sm text-gray-600">Searching locations...</span>
            </div>
          ) : suggestions.length > 0 ? (
            <div className="py-1">
              {suggestions.map((location) => (
                <button
                  key={location.id}
                  onClick={() => handleLocationSelect(location)}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none border-b border-gray-100 last:border-b-0"
                >
                  <div className="flex items-start">
                    <MapPin className="h-4 w-4 text-gray-400 mt-0.5 mr-3 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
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
                                                          Quality: {Math.round((location.importance || 0) * 100)}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : searchTerm.length >= 3 ? (
            <div className="px-4 py-3 text-sm text-gray-500">
              No locations found. Try a different search term or use manual coordinates.
            </div>
          ) : null}
        </div>
      )}

      {/* Quick Location Options */}
      {!searchTerm && !selectedLocation && (
        <div className="mt-2">
          <p className="text-xs text-gray-500 mb-2">Quick options:</p>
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
          <div className="mt-3">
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

      {/* Selected location info */}
      {selectedLocation && (
        <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center text-sm text-blue-800">
            <MapPin className="h-4 w-4 mr-2" />
            <span className="font-medium">Selected:</span>
            <span className="ml-1">{formatLocationName(selectedLocation.display_name)}</span>
          </div>
          {selectedLocation.address && (
            <div className="text-xs text-blue-600 mt-1">
              {formatAddressDetails(selectedLocation)}
            </div>
          )}
          <div className="text-xs text-blue-600 mt-1">
            Coordinates: {selectedLocation.lat}, {selectedLocation.lon}
          </div>
        </div>
      )}
    </div>
  )
}

export default LocationPicker 