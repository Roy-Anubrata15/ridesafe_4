import React, { useState, useEffect } from 'react'
import { useUserData } from '../../../../contexts/UserDataContext'
import { MapService } from '../../../../services/mapService'
import { Map, MapMarker, RouteLine } from '../../../../shared/components/Map'
import { Card, CardHeader, CardTitle, CardContent, Button } from '../../../../shared/components/ui'
import { BusRoute, Bus, School, Location, Attendance } from '../../../../types'
import { MapPin, Clock, Navigation, Users, Car } from 'lucide-react'
import toast from 'react-hot-toast'

export const TrackingTab: React.FC = () => {
  const { student, loading } = useUserData()
  
  // State
  const [currentRoute, setCurrentRoute] = useState<BusRoute | null>(null)
  const [currentBus, setCurrentBus] = useState<Bus | null>(null)
  const [school, setSchool] = useState<School | null>(null)
  const [attendance, setAttendance] = useState<Attendance | null>(null)
  const [mapMarkers, setMapMarkers] = useState<MapMarker[]>([])
  const [routeLines, setRouteLines] = useState<RouteLine[]>([])
  const [mapCenter, setMapCenter] = useState<[number, number]>([77.2090, 28.6139])
  const [isGoingToday, setIsGoingToday] = useState(false)

  // Load tracking data
  useEffect(() => {
    const loadTrackingData = async () => {
      if (!student) return

      try {
        // Check today's attendance
        const today = new Date().toISOString().split('T')[0]
        const attendanceData = await MapService.getAttendanceByStudent(student.id, today)
        setAttendance(attendanceData)
        setIsGoingToday(attendanceData?.status === 'going')

        if (!attendanceData || attendanceData.status !== 'going') {
          return // Don't load route data if student is not going today
        }

        // Get student's route (this would need to be implemented based on your data structure)
        // For now, we'll simulate this
        const routes = await MapService.getRoutes()
        const studentRoute = routes.find(route => route.studentIds.includes(student.id))
        
        if (studentRoute) {
          setCurrentRoute(studentRoute)
          
          // Get school info
          if (studentRoute.schoolId) {
            const schoolData = await MapService.getSchoolById(studentRoute.schoolId)
            setSchool(schoolData)
          }
          
          // Get bus info
          if (studentRoute.driverId) {
            const busData = await MapService.getBusByDriver(studentRoute.driverId)
            setCurrentBus(busData)
            
            // Set up real-time listener for bus location
            if (busData) {
              const unsubscribeBus = MapService.subscribeToBusLocation(busData.id, (bus) => {
                setCurrentBus(bus)
                updateMapData()
              })
              
              return () => unsubscribeBus()
            }
          }
          
          // Update map center
          if (studentRoute.stops.length > 0) {
            const centerLat = studentRoute.stops.reduce((sum, stop) => sum + stop.lat, 0) / studentRoute.stops.length
            const centerLng = studentRoute.stops.reduce((sum, stop) => sum + stop.lng, 0) / studentRoute.stops.length
            setMapCenter([centerLng, centerLat])
          }
        }
        
      } catch (error) {
        console.error('Error loading tracking data:', error)
        toast.error('Failed to load tracking information')
      }
    }

    loadTrackingData()
  }, [student])

  // Update map data
  const updateMapData = () => {
    const markers: MapMarker[] = []
    const routes: RouteLine[] = []

    // Add school marker
    if (school) {
      markers.push({
        id: `school-${school.id}`,
        type: 'school',
        location: school.location,
        title: school.name,
        description: school.address,
        color: '#3B82F6'
      })
    }

    // Add bus marker
    if (currentBus) {
      markers.push({
        id: `bus-${currentBus.id}`,
        type: 'bus',
        location: currentBus.currentLocation,
        title: `Bus ${currentBus.vehicleNumber}`,
        description: 'Your child\'s bus',
        color: '#10B981'
      })
    }

    // Add student's pickup and drop locations
    if (student?.pickupLocation) {
      markers.push({
        id: 'pickup',
        type: 'student',
        location: typeof student.pickupLocation === 'string' ? { lat: 0, lng: 0 } : (student.pickupLocation || { lat: 0, lng: 0 }),
        title: 'Pickup Location',
        description: 'Your child\'s pickup point',
        color: '#F59E0B'
      })
    }

    if (student?.dropLocation) {
      markers.push({
        id: 'drop',
        type: 'student',
        location: typeof student.dropLocation === 'string' ? { lat: 0, lng: 0 } : (student.dropLocation || { lat: 0, lng: 0 }),
        title: 'Drop Location',
        description: 'Your child\'s drop point',
        color: '#EF4444'
      })
    }

    // Add route line
    if (currentRoute && currentRoute.stops.length > 1) {
      const coordinates: [number, number][] = currentRoute.stops.map(stop => [stop.lng, stop.lat])
      routes.push({
        id: `route-${currentRoute.id}`,
        type: 'route',
        coordinates,
        color: '#3B82F6',
        width: 4,
        opacity: 0.8
      })
    }

    setMapMarkers(markers)
    setRouteLines(routes)
  }

  useEffect(() => {
    updateMapData()
  }, [currentRoute, currentBus, school, student])

  // Handle attendance toggle
  const handleAttendanceToggle = async () => {
    if (!student) return

    try {
      const today = new Date().toISOString().split('T')[0]
      const newStatus = isGoingToday ? 'not_going' : 'going'
      
      await MapService.updateAttendance({
        studentId: student.id,
        date: today,
        status: newStatus
      })
      
      setIsGoingToday(newStatus === 'going')
      setAttendance({
        id: '',
        studentId: student.id,
        date: today,
        status: newStatus,
        updatedAt: new Date()
      })
      
      toast.success(`Marked as ${newStatus === 'going' ? 'going' : 'not going'} today`)
    } catch (error) {
      console.error('Error updating attendance:', error)
      toast.error('Failed to update attendance')
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Live Tracking</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!student) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Live Tracking</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">No student information available.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Attendance Status */}
      <Card>
        <CardHeader>
          <CardTitle>Today's Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`w-4 h-4 rounded-full ${isGoingToday ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <span className="text-sm font-medium">
                {isGoingToday ? 'Going to school today' : 'Not going to school today'}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAttendanceToggle}
            >
              {isGoingToday ? 'Mark as Not Going' : 'Mark as Going'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Live Tracking Map */}
      <Card>
        <CardHeader>
          <CardTitle>Live Bus Tracking</CardTitle>
        </CardHeader>
        <CardContent>
          {isGoingToday ? (
            <div className="space-y-4">
              <div className="h-[500px]">
                <Map
                  center={mapCenter}
                  zoom={12}
                  markers={mapMarkers}
                  routes={routeLines}
                  onMarkerClick={(marker) => {
                    console.log('Marker clicked:', marker)
                  }}
                  className="h-full"
                />
              </div>
              
              {/* Tracking Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <Car className="w-6 h-6 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Bus Status</p>
                    <p className="text-sm text-gray-600">
                      {currentBus ? 'Active' : 'Not assigned'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <MapPin className="w-6 h-6 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Route</p>
                    <p className="text-sm text-gray-600">
                      {currentRoute?.name || 'Not assigned'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <Clock className="w-6 h-6 text-orange-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Last Update</p>
                    <p className="text-sm text-gray-600">
                      {currentBus?.lastUpdated ? 
                        new Date(currentBus.lastUpdated).toLocaleTimeString() : 
                        'Never'
                      }
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Navigation className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Tracking Available</h3>
              <p className="text-gray-600 mb-4">
                Your child is not going to school today. Mark as "going" to enable live tracking.
              </p>
              <Button onClick={handleAttendanceToggle}>
                Mark as Going Today
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Route Information */}
      {currentRoute && (
        <Card>
          <CardHeader>
            <CardTitle>Route Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-3">Route Details</h3>
                <div className="space-y-2">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Route Name</p>
                    <p className="text-sm text-gray-900">{currentRoute.name}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">School</p>
                    <p className="text-sm text-gray-900">{school?.name || 'Not assigned'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Stops</p>
                    <p className="text-sm text-gray-900">{currentRoute.stops.length}</p>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-3">Your Child's Stops</h3>
                <div className="space-y-2">
                  {student.pickupLocation && (
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-orange-500" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Pickup</p>
                        <p className="text-sm text-gray-600">
                          {typeof student.pickupLocation === 'string' ? student.pickupLocation : (student.pickupLocation && typeof student.pickupLocation === 'object' ? (student.pickupLocation.address || `${student.pickupLocation.lat?.toFixed(6) || 0}, ${student.pickupLocation.lng?.toFixed(6) || 0}`) : 'Location not set')}
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {student.dropLocation && (
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-red-500" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Drop</p>
                        <p className="text-sm text-gray-600">
                          {typeof student.dropLocation === 'string' ? student.dropLocation : (student.dropLocation && typeof student.dropLocation === 'object' ? (student.dropLocation.address || `${student.dropLocation.lat?.toFixed(6) || 0}, ${student.dropLocation.lng?.toFixed(6) || 0}`) : 'Location not set')}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bus Information */}
      {currentBus && (
        <Card>
          <CardHeader>
            <CardTitle>Bus Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-600">Vehicle Number</p>
                <p className="text-sm text-gray-900">{currentBus.vehicleNumber}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Status</p>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                  currentBus.status === 'active' ? 'bg-green-100 text-green-800' :
                  currentBus.status === 'maintenance' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {currentBus.status.charAt(0).toUpperCase() + currentBus.status.slice(1)}
                </span>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Last Location Update</p>
                <p className="text-sm text-gray-900">
                  {new Date(currentBus.lastUpdated).toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
} 