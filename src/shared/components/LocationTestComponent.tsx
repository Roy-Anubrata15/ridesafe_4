import React, { useState } from 'react'
import { MapPin, Wifi, Smartphone, AlertCircle, CheckCircle, XCircle } from 'lucide-react'
import { GeocodingService } from '../../services/geocodingService'
import { Location } from '../../types'
import toast from 'react-hot-toast'

interface LocationTestComponentProps {
  onLocationDetected?: (location: Location) => void
  onClose?: () => void
}

export const LocationTestComponent: React.FC<LocationTestComponentProps> = ({
  onLocationDetected,
  onClose
}) => {
  const [isTesting, setIsTesting] = useState(false)
  const [testResults, setTestResults] = useState<{
    geolocationSupported: boolean
    permissionStatus: string
    locationDetected: boolean
    accuracy: number | null
    address: string | null
    error: string | null
  }>({
    geolocationSupported: false,
    permissionStatus: 'unknown',
    locationDetected: false,
    accuracy: null,
    address: null,
    error: null
  })

  const runLocationTest = async () => {
    setIsTesting(true)
    setTestResults({
      geolocationSupported: false,
      permissionStatus: 'unknown',
      locationDetected: false,
      accuracy: null,
      address: null,
      error: null
    })

    try {
      // Test 1: Check if geolocation is supported
      const geolocationSupported = 'geolocation' in navigator
      setTestResults(prev => ({ ...prev, geolocationSupported }))

      if (!geolocationSupported) {
        setTestResults(prev => ({ 
          ...prev, 
          error: 'Geolocation is not supported by this browser' 
        }))
        return
      }

      // Test 2: Check permission status
      let permissionStatus = 'unknown'
      if ('permissions' in navigator) {
        try {
          const permission = await navigator.permissions.query({ name: 'geolocation' as PermissionName })
          permissionStatus = permission.state
          setTestResults(prev => ({ ...prev, permissionStatus }))
        } catch (error) {
          console.log('Permission query not supported')
        }
      }

      // Test 3: Try to get current location
      toast.loading('🔍 Testing location detection...', { duration: 2000 })
      
      const location = await GeocodingService.getCurrentLocationWithConfirmation()
      
      if (location) {
        setTestResults(prev => ({
          ...prev,
          locationDetected: true,
          address: location.address,
          accuracy: location.address?.includes('GPS Accuracy: ') 
            ? parseInt(location.address.match(/GPS Accuracy: (\d+)m/)?.[1] || '0')
            : null
        }))
        
        toast.success('✅ Location test successful!')
        
        if (onLocationDetected) {
          onLocationDetected(location)
        }
      } else {
        setTestResults(prev => ({
          ...prev,
          error: 'Failed to detect location'
        }))
        toast.error('❌ Location test failed')
      }

    } catch (error) {
      console.error('Location test error:', error)
      setTestResults(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Unknown error'
      }))
      toast.error('❌ Location test error')
    } finally {
      setIsTesting(false)
    }
  }

  const getStatusIcon = (condition: boolean) => {
    return condition ? (
      <CheckCircle className="w-5 h-5 text-green-500" />
    ) : (
      <XCircle className="w-5 h-5 text-red-500" />
    )
  }

  const getAccuracyColor = (accuracy: number | null) => {
    if (!accuracy) return 'text-gray-500'
    if (accuracy <= 10) return 'text-green-600'
    if (accuracy <= 25) return 'text-blue-600'
    if (accuracy <= 50) return 'text-yellow-600'
    return 'text-red-600'
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Location Detection Test</h3>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XCircle className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="space-y-4">
        {/* Test Results */}
        <div className="space-y-3">
          <div className="flex items-center space-x-3">
            {getStatusIcon(testResults.geolocationSupported)}
            <span className="text-sm">
              Geolocation Support: {testResults.geolocationSupported ? 'Supported' : 'Not Supported'}
            </span>
          </div>

          {testResults.geolocationSupported && (
            <div className="flex items-center space-x-3">
              <MapPin className="w-5 h-5 text-blue-500" />
              <span className="text-sm">
                Permission: {testResults.permissionStatus}
              </span>
            </div>
          )}

          {testResults.locationDetected && (
            <>
              <div className="flex items-center space-x-3">
                {getStatusIcon(true)}
                <span className="text-sm text-green-600">Location Detected</span>
              </div>

              {testResults.accuracy && (
                <div className="flex items-center space-x-3">
                  <Smartphone className="w-5 h-5 text-blue-500" />
                  <span className={`text-sm ${getAccuracyColor(testResults.accuracy)}`}>
                    Accuracy: {testResults.accuracy}m
                  </span>
                </div>
              )}

              {testResults.address && (
                <div className="bg-gray-50 p-3 rounded-md">
                  <p className="text-sm font-medium text-gray-700 mb-1">Detected Address:</p>
                  <p className="text-sm text-gray-600">{testResults.address}</p>
                </div>
              )}
            </>
          )}

          {testResults.error && (
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
              <div className="text-sm text-red-600">
                <p className="font-medium">Error:</p>
                <p>{testResults.error}</p>
              </div>
            </div>
          )}
        </div>

        {/* Troubleshooting Tips */}
        {testResults.error && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
            <h4 className="text-sm font-medium text-yellow-800 mb-2">Troubleshooting Tips:</h4>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>• Enable location services in your browser settings</li>
              <li>• Allow location access when prompted</li>
              <li>• Ensure you have a GPS signal (outdoors works better)</li>
              <li>• Check your internet connection</li>
              <li>• Try refreshing the page and testing again</li>
            </ul>
          </div>
        )}

        {/* Test Button */}
        <button
          onClick={runLocationTest}
          disabled={isTesting}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
        >
          {isTesting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              <span>Testing...</span>
            </>
          ) : (
            <>
              <MapPin className="w-4 h-4" />
              <span>Test Current Location</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}



