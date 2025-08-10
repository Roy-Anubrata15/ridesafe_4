import React from 'react'
import { Map, MapMarker } from './Map'
import { Location } from '../../types'

interface LocationMapPreviewProps {
  pickupLocation: Location | null
  dropLocation: Location | null
  className?: string
}

export const LocationMapPreview: React.FC<LocationMapPreviewProps> = ({
  pickupLocation,
  dropLocation,
  className = ''
}) => {
  // Create markers for pickup and drop locations
  const markers: MapMarker[] = []
  
  if (pickupLocation) {
    markers.push({
      id: 'pickup',
      type: 'stop',
      location: pickupLocation,
      title: 'Pickup Location',
      description: 'Student pickup point',
      color: '#10B981', // Green color for pickup
      icon: '📍'
    })
  }
  
  if (dropLocation) {
    markers.push({
      id: 'drop',
      type: 'stop',
      location: dropLocation,
      title: 'Drop Location',
      description: 'Student drop point',
      color: '#EF4444', // Red color for drop
      icon: '📍'
    })
  }

  // Calculate center point if both locations are available
  let center: [number, number] | undefined
  if (pickupLocation && dropLocation) {
    center = [
      (pickupLocation.lng + dropLocation.lng) / 2,
      (pickupLocation.lat + dropLocation.lat) / 2
    ]
  } else if (pickupLocation) {
    center = [pickupLocation.lng, pickupLocation.lat]
  } else if (dropLocation) {
    center = [dropLocation.lng, dropLocation.lat]
  }

  // Don't render if no locations are set
  if (!pickupLocation && !dropLocation) {
    return (
      <div className={`p-4 text-center text-gray-500 bg-gray-50 rounded-lg border ${className}`}>
        <p>Select pickup and drop locations to see them on the map</p>
      </div>
    )
  }

  return (
    <div className={className}>
      <h4 className="text-sm font-medium text-gray-700 mb-2">Location Preview</h4>
      <div className="h-64 rounded-lg overflow-hidden border">
        <Map
          center={center}
          zoom={pickupLocation && dropLocation ? 12 : 14}
          markers={markers}
          showControls={false}
          className="w-full h-full"
        />
      </div>
      <div className="mt-2 flex items-center justify-center space-x-4 text-xs text-gray-600">
        {pickupLocation && (
          <div className="flex items-center">
            <div className="w-3 h-3 bg-green-500 rounded-full mr-1"></div>
            <span>Pickup Location</span>
          </div>
        )}
        {dropLocation && (
          <div className="flex items-center">
            <div className="w-3 h-3 bg-red-500 rounded-full mr-1"></div>
            <span>Drop Location</span>
          </div>
        )}
      </div>
    </div>
  )
} 