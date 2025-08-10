import { useState, useEffect } from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import { 
  Car, 
  MapPin, 
  Users, 
  
  LogOut,
  Building2,
  Route,
  CheckCircle,
  XCircle,
  Phone,
  Mail
} from 'lucide-react'
import { MapService } from '../../../services/mapService'
import { BusRoute, Bus, School, Location, Student, Attendance } from '../../../types'
import { Map, MapMarker, RouteLine } from '../../../shared/components/Map'
import { Button, Card, CardHeader, CardTitle, CardContent, Modal, Input } from '../../../shared/components/ui'
import toast from 'react-hot-toast'

const DriverDashboard = () => {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()
  
  // State
  const [loading, setLoading] = useState(true)
  const [schools, setSchools] = useState<School[]>([])
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null)
  const [schoolRoutes, setSchoolRoutes] = useState<BusRoute[]>([])
  const [schoolStudents, setSchoolStudents] = useState<Student[]>([])
  const [attendanceData, setAttendanceData] = useState<Attendance[]>([])
  const [currentBus, setCurrentBus] = useState<Bus | null>(null)
  const [activeTab, setActiveTab] = useState('schools')
  const [showLocationModal, setShowLocationModal] = useState(false)
  const [manualLocation, setManualLocation] = useState({ lat: '', lng: '' })
  
  // Map state
  const [mapMarkers, setMapMarkers] = useState<MapMarker[]>([])
  const [routeLines, setRouteLines] = useState<RouteLine[]>([])
  const [mapCenter, setMapCenter] = useState<[number, number]>([77.2090, 28.6139])

  // Load all schools and driver data
  useEffect(() => {
    const loadDriverData = async () => {
      if (!currentUser?.uid) return

      try {
        setLoading(true)
        
        // Get all schools
        const schoolsData = await MapService.getSchools()
        setSchools(schoolsData)
        
        // Get driver's bus
        const busData = await MapService.getBusByDriver(currentUser.uid)
        setCurrentBus(busData)
        
        // Set up real-time listeners for bus location
        if (busData) {
          const unsubscribeBus = MapService.subscribeToBusLocation(busData.id, (bus) => {
            setCurrentBus(bus)
            if (selectedSchool) {
              updateMapData()
            }
          })
          
          return () => unsubscribeBus()
        }
        
      } catch (error) {
        console.error('Error loading driver data:', error)
        toast.error('Failed to load driver data')
      } finally {
        setLoading(false)
      }
    }

    loadDriverData()
  }, [currentUser?.uid])

  // Load school-specific data when school is selected
  useEffect(() => {
    const loadSchoolData = async () => {
      if (!selectedSchool) return

      try {
        // Get routes for this school
        const routes = await MapService.getRoutesBySchool(selectedSchool.id)
        setSchoolRoutes(routes)
        
        // Get students for this school (this would need to be implemented in MapService)
        // For now, we'll use a placeholder - you'll need to implement this
        const students = await getStudentsBySchool(selectedSchool.id)
        setSchoolStudents(students)
        
        // Get today's attendance
        const today = new Date().toISOString().split('T')[0]
        const attendance = await MapService.getAttendanceByDate(today)
        const schoolAttendance = attendance.filter(a => 
          students.some(s => s.id === a.studentId)
        )
        setAttendanceData(schoolAttendance)
        
        // Update map center to school location
        setMapCenter([selectedSchool.location.lng, selectedSchool.location.lat])
        
        // Update map data
        updateMapData()
        
      } catch (error) {
        console.error('Error loading school data:', error)
        toast.error('Failed to load school data')
      }
    }

    loadSchoolData()
  }, [selectedSchool])

  // Get students by school using MapService
  const getStudentsBySchool = async (schoolId: string): Promise<Student[]> => {
    return await MapService.getStudentsBySchool(schoolId)
  }

  // Update map data when school data changes
  const updateMapData = () => {
    if (!selectedSchool) return

    const markers: MapMarker[] = []
    const routes: RouteLine[] = []

    // Add school marker
    markers.push({
      id: `school-${selectedSchool.id}`,
      type: 'school',
      location: selectedSchool.location,
      title: selectedSchool.name,
      description: selectedSchool.address,
      color: '#3B82F6'
    })

    // Add bus marker if available
    if (currentBus) {
      markers.push({
        id: `bus-${currentBus.id}`,
        type: 'bus',
        location: currentBus.currentLocation,
        title: `Bus ${currentBus.vehicleNumber}`,
        description: 'Current bus location',
        color: '#10B981'
      })
    }

    // Add student markers (only those going today)
    const goingStudents = schoolStudents.filter(student => {
      const attendance = attendanceData.find(a => a.studentId === student.id)
      return attendance?.status === 'going'
    })

    goingStudents.forEach(student => {
      if (student.pickupLocation) {
        markers.push({
          id: `student-${student.id}`,
          type: 'student',
          location: typeof student.pickupLocation === 'string' ? { lat: 0, lng: 0, address: student.pickupLocation } : student.pickupLocation,
          title: student.name,
          description: 'Pickup location',
          color: '#F59E0B'
        })
      }
    })

    // Add route lines
    schoolRoutes.forEach(route => {
      if (route.stops.length > 1) {
        const coordinates: [number, number][] = route.stops.map(stop => [stop.lng, stop.lat])
        routes.push({
          id: `route-${route.id}`,
          type: 'route',
          coordinates,
          color: '#8B5CF6',
          width: 4,
          opacity: 0.8
        })
      }
    })

    setMapMarkers(markers)
    setRouteLines(routes)
  }

  const handleSchoolSelect = (school: School) => {
    setSelectedSchool(school)
    setActiveTab('route')
  }

  const handleUpdateLocation = async () => {
    if (!currentBus || !manualLocation.lat || !manualLocation.lng) {
      toast.error('Please enter valid coordinates')
      return
    }

    try {
      const location: Location = {
        lat: parseFloat(manualLocation.lat),
        lng: parseFloat(manualLocation.lng)
      }
      
      await MapService.updateBusLocation(currentBus.id, location)
      setManualLocation({ lat: '', lng: '' })
      setShowLocationModal(false)
      toast.success('Location updated successfully')
    } catch (error) {
      console.error('Error updating location:', error)
      toast.error('Failed to update location')
    }
  }

  const handleAutoLocation = async () => {
    if (!currentBus) return

    try {
      // Simulate GPS location (in real app, this would use actual GPS)
      const currentLocation = currentBus.currentLocation
      const randomOffset = () => (Math.random() - 0.5) * 0.01 // Small random offset
      
      const newLocation: Location = {
        lat: currentLocation.lat + randomOffset(),
        lng: currentLocation.lng + randomOffset()
      }
      
      await MapService.updateBusLocation(currentBus.id, newLocation)
      toast.success('Location updated automatically')
    } catch (error) {
      console.error('Error updating location:', error)
      toast.error('Failed to update location')
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login')
    } catch (error) {
      console.error('Error logging out:', error)
    }
  }

  if (!currentUser) return null
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading driver dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Car className="w-8 h-8 text-orange-600" />
                <h1 className="text-2xl font-bold text-gray-900">Driver Dashboard</h1>
              </div>
              {currentBus && (
                <div className="bg-orange-100 px-3 py-1 rounded-full">
                  <span className="text-sm font-medium text-orange-800">
                    Bus: {currentBus.vehicleNumber}
                  </span>
                </div>
              )}
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-600">
                <span>Welcome, {currentUser.email}</span>
              </div>
              <Button
                onClick={() => setShowLocationModal(true)}
                className="bg-orange-600 hover:bg-orange-700"
              >
                <MapPin className="w-4 h-4 mr-2" />
                Update Location
              </Button>
              <Button
                onClick={handleLogout}
                variant="outline"
                className="text-gray-600 hover:text-gray-800"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <nav className="flex space-x-6 min-w-max">
          {[
            { id: 'schools', label: 'Schools', icon: Building2 },
            { id: 'route', label: 'Route', icon: Route },
            { id: 'students', label: 'Students', icon: Users }
          ].map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-orange-100 text-orange-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Tab Content */}
        <div className="mt-6 space-y-6">
          {/* Schools Tab */}
          {activeTab === 'schools' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {schools.map((school) => (
                <Card
                  key={school.id}
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => handleSchoolSelect(school)}
                >
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Building2 className="w-5 h-5 text-blue-600" />
                      <span>{school.name}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm text-gray-600 flex items-center">
                        <MapPin className="w-4 h-4 mr-2" />
                        {school.address}
                      </p>
                      {school.phoneNumber && (
                        <p className="text-sm text-gray-600 flex items-center">
                          <Phone className="w-4 h-4 mr-2" />
                          {school.phoneNumber}
                        </p>
                      )}
                      {school.email && (
                        <p className="text-sm text-gray-600 flex items-center">
                          <Mail className="w-4 h-4 mr-2" />
                          {school.email}
                        </p>
                      )}
                    </div>
                    <div className="mt-4">
                      <Button className="w-full bg-blue-600 hover:bg-blue-700">
                        <Route className="w-4 h-4 mr-2" />
                        View Route
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Route Tab */}
          {activeTab === 'route' && selectedSchool && (
            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Route for {selectedSchool.name}
                </h2>
                
                {/* Map */}
                <div className="h-96 rounded-lg overflow-hidden">
                  <Map
                    center={mapCenter}
                    zoom={12}
                    markers={mapMarkers}
                    routes={routeLines}
                    className="w-full h-full"
                  />
                </div>
              </div>

              {/* Route Information */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Route className="w-5 h-5 text-purple-600" />
                      <span>Route Details</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {schoolRoutes.length > 0 ? (
                      <div className="space-y-4">
                        {schoolRoutes.map((route) => (
                          <div key={route.id} className="border rounded-lg p-4">
                            <h3 className="font-medium text-gray-900">{route.name}</h3>
                            <p className="text-sm text-gray-600 mt-1">
                              {route.stops.length} stops
                            </p>
                            <div className="mt-2 space-y-1">
                              {route.stops.map((stop, index) => (
                                <div key={index} className="text-sm text-gray-600">
                                  {index + 1}. {stop.address || `${stop.lat}, ${stop.lng}`}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500">No routes configured for this school.</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Users className="w-5 h-5 text-green-600" />
                      <span>Students Today</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {schoolStudents.map((student) => {
                        const attendance = attendanceData.find(a => a.studentId === student.id)
                        const isGoing = attendance?.status === 'going'
                        
                        return (
                          <div key={student.id} className="flex items-center justify-between p-2 border rounded">
                            <div>
                              <p className="font-medium">{student.name}</p>
                                                              <p className="text-sm text-gray-600">{student.class}</p>
                            </div>
                            <div className="flex items-center space-x-2">
                              {isGoing ? (
                                <CheckCircle className="w-5 h-5 text-green-600" />
                              ) : (
                                <XCircle className="w-5 h-5 text-red-600" />
                              )}
                              <span className={`text-sm ${isGoing ? 'text-green-600' : 'text-red-600'}`}>
                                {isGoing ? 'Going' : 'Not Going'}
                              </span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Students Tab */}
          {activeTab === 'students' && selectedSchool && (
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b">
                <h2 className="text-xl font-semibold text-gray-900">
                  Students - {selectedSchool.name}
                </h2>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {schoolStudents.map((student) => {
                    const attendance = attendanceData.find(a => a.studentId === student.id)
                    const isGoing = attendance?.status === 'going'
                    
                    return (
                      <Card key={student.id} className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-medium text-gray-900">
                              {student.name}
                            </h3>
                                                          <p className="text-sm text-gray-600">Class {student.class}</p>
                            {student.pickupLocation && (
                              <p className="text-xs text-gray-500 mt-1">
                                Pickup: {typeof student.pickupLocation === 'string' ? student.pickupLocation : (student.pickupLocation.address || `${student.pickupLocation.lat}, ${student.pickupLocation.lng}`)}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            {isGoing ? (
                              <CheckCircle className="w-5 h-5 text-green-600" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-600" />
                            )}
                          </div>
                        </div>
                      </Card>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Location Update Modal */}
      <Modal
        isOpen={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        title="Update Bus Location"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Latitude
            </label>
            <Input
              type="number"
              step="any"
              value={manualLocation.lat}
              onChange={(e) => setManualLocation(prev => ({ ...prev, lat: e.target.value }))}
              placeholder="Enter latitude"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Longitude
            </label>
            <Input
              type="number"
              step="any"
              value={manualLocation.lng}
              onChange={(e) => setManualLocation(prev => ({ ...prev, lng: e.target.value }))}
              placeholder="Enter longitude"
            />
          </div>
          <div className="flex space-x-3">
            <Button
              onClick={handleUpdateLocation}
              className="flex-1 bg-orange-600 hover:bg-orange-700"
            >
              Update Location
            </Button>
            <Button
              onClick={handleAutoLocation}
              variant="outline"
              className="flex-1"
            >
              Auto Update
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default DriverDashboard 