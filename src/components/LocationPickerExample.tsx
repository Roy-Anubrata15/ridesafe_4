import React, { useState } from 'react'
import { EnhancedLocationPicker } from '../shared/components/EnhancedLocationPicker'
import { LocationService } from '../services/locationService'
import { Location } from '../types'
import { toast } from 'react-hot-toast'

export const LocationPickerExample: React.FC = () => {
  const [pickupLocation, setPickupLocation] = useState('')
  const [dropLocation, setDropLocation] = useState('')
  const [pickupCoordinates, setPickupCoordinates] = useState<Location | null>(null)
  const [dropCoordinates, setDropCoordinates] = useState<Location | null>(null)
  const [savedLocations, setSavedLocations] = useState<any[]>([])

  // Handle pickup location change
  const handlePickupLocationChange = (address: string, coordinates?: Location) => {
    setPickupLocation(address)
    setPickupCoordinates(coordinates || null)
  }

  // Handle drop location change
  const handleDropLocationChange = (address: string, coordinates?: Location) => {
    setDropLocation(address)
    setDropCoordinates(coordinates || null)
  }

  // Save pickup location to backend
  const handleSavePickupLocation = async (address: string, coordinates: Location) => {
    try {
      // Example user ID - in real app, get from auth context
      const userId = 'user_123'
      
      const locationId = await LocationService.saveLocation(
        userId,
        'Pickup Location',
        address,
        coordinates,
        'other',
        false
      )
      
      toast.success(`✅ Pickup location saved with ID: ${locationId}`)
      
      // Also save as student location if needed
      const studentId = 'student_456'
      await LocationService.saveStudentLocation(
        studentId,
        'pickup',
        address,
        coordinates
      )
      
      console.log('📍 Pickup location saved to Firebase:', {
        address,
        coordinates,
        locationId
      })
    } catch (error) {
      console.error('❌ Error saving pickup location:', error)
      toast.error('Failed to save pickup location')
    }
  }

  // Save drop location to backend
  const handleSaveDropLocation = async (address: string, coordinates: Location) => {
    try {
      // Example user ID - in real app, get from auth context
      const userId = 'user_123'
      
      const locationId = await LocationService.saveLocation(
        userId,
        'Drop Location',
        address,
        coordinates,
        'other',
        false
      )
      
      toast.success(`✅ Drop location saved with ID: ${locationId}`)
      
      // Also save as student location if needed
      const studentId = 'student_456'
      await LocationService.saveStudentLocation(
        studentId,
        'drop',
        address,
        coordinates
      )
      
      console.log('📍 Drop location saved to Firebase:', {
        address,
        coordinates,
        locationId
      })
    } catch (error) {
      console.error('❌ Error saving drop location:', error)
      toast.error('Failed to save drop location')
    }
  }

  // Load saved locations
  const loadSavedLocations = async () => {
    try {
      const userId = 'user_123'
      const locations = await LocationService.getUserLocations(userId)
      setSavedLocations(locations)
      toast.success(`✅ Loaded ${locations.length} saved locations`)
    } catch (error) {
      console.error('❌ Error loading saved locations:', error)
      toast.error('Failed to load saved locations')
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          📍 Enhanced Location Picker Demo
        </h1>
        <p className="text-gray-600">
          Enter address manually OR allow access to current location • See location on map • Drag pin to adjust • Auto-fill address • Save to Firebase
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Pickup Location */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800 flex items-center">
            🚌 Pickup Location
          </h2>
          <EnhancedLocationPicker
            value={pickupLocation}
            onChange={handlePickupLocationChange}
            onSave={handleSavePickupLocation}
            placeholder="Enter pickup address..."
            label="Student Pickup Address"
            required={true}
            enableManualCoordinates={true}
            enableCurrentLocation={true}
            enableMap={true}
            center={[22.5726, 88.3639]} // Kolkata center
            zoom={12}
          />
          
          {pickupCoordinates && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="text-sm font-medium text-blue-800 mb-2">📍 Pickup Coordinates</h3>
              <p className="text-sm text-blue-700">
                <strong>Address:</strong> {pickupLocation}
              </p>
              <p className="text-sm text-blue-700">
                <strong>Latitude:</strong> {pickupCoordinates.lat.toFixed(6)}
              </p>
              <p className="text-sm text-blue-700">
                <strong>Longitude:</strong> {pickupCoordinates.lng.toFixed(6)}
              </p>
            </div>
          )}
        </div>

        {/* Drop Location */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800 flex items-center">
            🏫 Drop Location
          </h2>
          <EnhancedLocationPicker
            value={dropLocation}
            onChange={handleDropLocationChange}
            onSave={handleSaveDropLocation}
            placeholder="Enter drop address..."
            label="School Drop Address"
            required={true}
            enableManualCoordinates={true}
            enableCurrentLocation={true}
            enableMap={true}
            center={[22.5726, 88.3639]} // Kolkata center
            zoom={12}
          />
          
          {dropCoordinates && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="text-sm font-medium text-green-800 mb-2">📍 Drop Coordinates</h3>
              <p className="text-sm text-green-700">
                <strong>Address:</strong> {dropLocation}
              </p>
              <p className="text-sm text-green-700">
                <strong>Latitude:</strong> {dropCoordinates.lat.toFixed(6)}
              </p>
              <p className="text-sm text-green-700">
                <strong>Longitude:</strong> {dropCoordinates.lng.toFixed(6)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Route Summary */}
      {(pickupCoordinates && dropCoordinates) && (
        <div className="p-6 bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">🚌 Route Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium text-blue-800 mb-2">📍 Pickup Point</h4>
              <p className="text-sm text-gray-700">{pickupLocation}</p>
              <p className="text-xs text-gray-500">
                {pickupCoordinates.lat.toFixed(6)}, {pickupCoordinates.lng.toFixed(6)}
              </p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-green-800 mb-2">🏫 Drop Point</h4>
              <p className="text-sm text-gray-700">{dropLocation}</p>
              <p className="text-xs text-gray-500">
                {dropCoordinates.lat.toFixed(6)}, {dropCoordinates.lng.toFixed(6)}
              </p>
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t border-blue-200">
            <button
              onClick={loadSavedLocations}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              📋 Load Saved Locations
            </button>
          </div>
        </div>
      )}

      {/* Saved Locations */}
      {savedLocations.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800">💾 Saved Locations</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedLocations.map((location) => (
              <div key={location.id} className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                <h4 className="text-sm font-medium text-gray-800 mb-2">{location.name}</h4>
                <p className="text-sm text-gray-600 mb-2">{location.address}</p>
                <p className="text-xs text-gray-500">
                  {location.coordinates.lat.toFixed(6)}, {location.coordinates.lng.toFixed(6)}
                </p>
                <div className="flex items-center justify-between mt-2">
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    location.isDefault 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {location.isDefault ? '⭐ Default' : location.type}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(location.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Features Demo */}
      <div className="p-6 bg-gray-50 border border-gray-200 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">✨ Features Demo</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl mb-2">🔍</div>
            <h4 className="text-sm font-medium text-gray-800">Manual Entry</h4>
            <p className="text-xs text-gray-600">Type address to search</p>
          </div>
          <div className="text-center">
            <div className="text-2xl mb-2">📍</div>
            <h4 className="text-sm font-medium text-gray-800">GPS Location</h4>
            <p className="text-xs text-gray-600">Use current location</p>
          </div>
          <div className="text-center">
            <div className="text-2xl mb-2">🗺️</div>
            <h4 className="text-sm font-medium text-gray-800">Interactive Map</h4>
            <p className="text-xs text-gray-600">Click & drag pin</p>
          </div>
          <div className="text-center">
            <div className="text-2xl mb-2">💾</div>
            <h4 className="text-sm font-medium text-gray-800">Save to Backend</h4>
            <p className="text-xs text-gray-600">Firebase integration</p>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="p-6 bg-yellow-50 border border-yellow-200 rounded-lg">
        <h3 className="text-lg font-semibold text-yellow-800 mb-4">📋 How to Use</h3>
        <div className="space-y-2 text-sm text-yellow-700">
          <p>1. <strong>Manual Entry:</strong> Type an address in the search box</p>
          <p>2. <strong>Current Location:</strong> Click "Use Current Location" button</p>
          <p>3. <strong>Map Selection:</strong> Click "Show Map" and click on the map</p>
          <p>4. <strong>Drag Pin:</strong> Drag the marker to adjust location</p>
          <p>5. <strong>Auto-fill:</strong> Address automatically updates when pin is moved</p>
          <p>6. <strong>Save:</strong> Click "Save to Backend" to store in Firebase</p>
        </div>
      </div>
    </div>
  )
} 