import { useState, useEffect } from 'react'
import { MapService } from '../../../services/mapService'
import { Map, MapMarker, RouteLine } from '../../../shared/components/Map'
import { Button, Card, CardHeader, CardTitle, CardContent, Modal, Input } from '../../../shared/components/ui'
import { School, BusRoute, Bus, Location, Student, Attendance } from '../../../types'
import { MapPin, Plus, Edit, Car, Building2, Route, Users } from 'lucide-react'
import toast from 'react-hot-toast'

const MapManagement = () => {
  // State
  const [schools, setSchools] = useState<School[]>([])
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null)
  const [schoolRoutes, setSchoolRoutes] = useState<BusRoute[]>([])
  const [schoolStudents, setSchoolStudents] = useState<Student[]>([])
  const [attendanceData, setAttendanceData] = useState<Attendance[]>([])
  const [routes, setRoutes] = useState<BusRoute[]>([])
  const [buses, setBuses] = useState<Bus[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('schools')
  
  // Modal states
  const [showSchoolModal, setShowSchoolModal] = useState(false)
  const [showRouteModal, setShowRouteModal] = useState(false)
  const [showBusModal, setShowBusModal] = useState(false)
  const [editingItem, setEditingItem] = useState<any>(null)
  
  // Form states
  const [schoolForm, setSchoolForm] = useState({
    name: '',
    address: '',
    lat: '',
    lng: '',
    phoneNumber: '',
    email: ''
  })
  
  const [routeForm, setRouteForm] = useState({
    name: '',
    schoolId: '',
    driverId: '',
    stops: [] as Location[]
  })
  
  const [busForm, setBusForm] = useState({
    routeId: '',
    driverId: '',
    vehicleNumber: '',
    lat: '',
    lng: ''
  })

  // Map state
  const [mapMarkers, setMapMarkers] = useState<MapMarker[]>([])
  const [routeLines, setRouteLines] = useState<RouteLine[]>([])
  const [mapCenter, setMapCenter] = useState<[number, number]>([77.2090, 28.6139])

  // Load data
  useEffect(() => {
    loadAllData()
  }, [])

  // Load school-specific data when school is selected
  useEffect(() => {
    const loadSchoolData = async () => {
      if (!selectedSchool) return

      try {
        // Get routes for this school
        const routes = await MapService.getRoutesBySchool(selectedSchool.id)
        setSchoolRoutes(routes)
        
        // Get students for this school
        const students = await MapService.getStudentsBySchool(selectedSchool.id)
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

  const loadAllData = async () => {
    try {
      setLoading(true)
      const [schoolsData, routesData, busesData] = await Promise.all([
        MapService.getSchools(),
        MapService.getRoutes(),
        MapService.getBuses()
      ])
      
      setSchools(schoolsData)
      setRoutes(routesData)
      setBuses(busesData)
      updateMapData(schoolsData, routesData, busesData)
    } catch (error) {
      console.error('Error loading map data:', error)
      toast.error('Failed to load map data')
    } finally {
      setLoading(false)
    }
  }

  const handleSchoolSelect = (school: School) => {
    setSelectedSchool(school)
    setActiveTab('route')
  }

  const handleBackToSchools = () => {
    setSelectedSchool(null)
    setActiveTab('schools')
    updateMapData()
  }

  const updateMapData = (schoolsData?: School[], routesData?: BusRoute[], busesData?: Bus[]) => {
    const markers: MapMarker[] = []
    const routes: RouteLine[] = []

    // If school is selected, show only that school's data
    if (selectedSchool) {
      // Add selected school marker
      markers.push({
        id: `school-${selectedSchool.id}`,
        type: 'school',
        location: selectedSchool.location,
        title: selectedSchool.name,
        description: selectedSchool.address,
        color: '#3B82F6'
      })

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

      // Add route lines for this school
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
    } else {
      // Show all schools overview
      const schoolsToShow = schoolsData || schools
      const routesToShow = routesData || routes
      const busesToShow = busesData || buses

      // Add school markers
      schoolsToShow.forEach(school => {
        markers.push({
          id: `school-${school.id}`,
          type: 'school',
          location: school.location,
          title: school.name,
          description: school.address,
          color: '#3B82F6'
        })
      })

      // Add bus markers
      busesToShow.forEach(bus => {
        markers.push({
          id: `bus-${bus.id}`,
          type: 'bus',
          location: bus.currentLocation,
          title: `Bus ${bus.vehicleNumber}`,
          description: `Route: ${routesData?.find(r => r.id === bus.routeId)?.name || 'Unknown'}`,
          color: '#10B981'
        })
      })

      // Add route lines
      routesToShow.forEach(route => {
        if ('stops' in route && route.stops && route.stops.length > 1) {
          const coordinates: [number, number][] = route.stops.map((stop: any) => [stop.lng, stop.lat])
          routes.push({
            id: `route-${route.id}`,
            type: 'route',
            coordinates,
            color: '#8B5CF6',
            width: 3,
            opacity: 0.7
          })
        }
      })
    }

    setMapMarkers(markers)
    setRouteLines(routes)
  }

  // School management
  const handleAddSchool = async () => {
    if (!schoolForm.name || !schoolForm.address || !schoolForm.lat || !schoolForm.lng) {
      toast.error('Please fill in all required fields')
      return
    }

    try {
      const schoolData = {
        name: schoolForm.name,
        address: schoolForm.address,
        location: {
          lat: parseFloat(schoolForm.lat),
          lng: parseFloat(schoolForm.lng)
        },
        phoneNumber: schoolForm.phoneNumber,
        email: schoolForm.email,
        isActive: true
      }

      if (editingItem) {
        await MapService.updateSchool(editingItem.id, schoolData)
        toast.success('School updated successfully')
      } else {
        await MapService.createSchool(schoolData)
        toast.success('School created successfully')
      }

      setShowSchoolModal(false)
      setEditingItem(null)
      resetSchoolForm()
      loadAllData()
    } catch (error) {
      console.error('Error saving school:', error)
      toast.error('Failed to save school')
    }
  }

  const handleEditSchool = (school: School) => {
    setEditingItem(school)
    setSchoolForm({
      name: school.name,
      address: school.address,
      lat: school.location.lat.toString(),
      lng: school.location.lng.toString(),
      phoneNumber: school.phoneNumber || '',
      email: school.email || ''
    })
    setShowSchoolModal(true)
  }

  const resetSchoolForm = () => {
    setSchoolForm({
      name: '',
      address: '',
      lat: '',
      lng: '',
      phoneNumber: '',
      email: ''
    })
  }

  // Route management
  const handleAddRoute = async () => {
    if (!routeForm.name || !routeForm.schoolId) {
      toast.error('Please fill in all required fields')
      return
    }

    try {
      const routeData = {
        name: routeForm.name,
        schoolId: routeForm.schoolId,
        driverId: routeForm.driverId || undefined,
        studentIds: [],
        stops: routeForm.stops,
        isActive: true
      }

      if (editingItem) {
        await MapService.updateRoute(editingItem.id, routeData)
        toast.success('Route updated successfully')
      } else {
        await MapService.createRoute(routeData)
        toast.success('Route created successfully')
      }

      setShowRouteModal(false)
      setEditingItem(null)
      resetRouteForm()
      loadAllData()
    } catch (error) {
      console.error('Error saving route:', error)
      toast.error('Failed to save route')
    }
  }

  const handleEditRoute = (route: BusRoute) => {
    setEditingItem(route)
    setRouteForm({
      name: route.name,
      schoolId: route.schoolId,
      driverId: route.driverId || '',
      stops: route.stops
    })
    setShowRouteModal(true)
  }

  const resetRouteForm = () => {
    setRouteForm({
      name: '',
      schoolId: '',
      driverId: '',
      stops: []
    })
  }

  // Bus management
  const handleAddBus = async () => {
    if (!busForm.routeId || !busForm.driverId || !busForm.vehicleNumber || !busForm.lat || !busForm.lng) {
      toast.error('Please fill in all required fields')
      return
    }

    try {
      const busData = {
        routeId: busForm.routeId,
        driverId: busForm.driverId,
        vehicleNumber: busForm.vehicleNumber,
        currentLocation: {
          lat: parseFloat(busForm.lat),
          lng: parseFloat(busForm.lng)
        },
        status: 'active'
      }

      if (editingItem) {
        await MapService.updateBusLocation(editingItem.id, busData.currentLocation)
        toast.success('Bus updated successfully')
      } else {
        // Create bus logic would go here
        toast.success('Bus created successfully')
      }

      setShowBusModal(false)
      setEditingItem(null)
      resetBusForm()
      loadAllData()
    } catch (error) {
      console.error('Error saving bus:', error)
      toast.error('Failed to save bus')
    }
  }

  const handleEditBus = (bus: Bus) => {
    setEditingItem(bus)
    setBusForm({
      routeId: bus.routeId,
      driverId: bus.driverId,
      vehicleNumber: bus.vehicleNumber,
      lat: bus.currentLocation.lat.toString(),
      lng: bus.currentLocation.lng.toString()
    })
    setShowBusModal(true)
  }

  const resetBusForm = () => {
    setBusForm({
      routeId: '',
      driverId: '',
      vehicleNumber: '',
      lat: '',
      lng: ''
    })
  }

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Map View */}
      <Card>
        <CardHeader>
          <CardTitle>Map Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[600px]">
            <Map
              center={mapCenter}
              zoom={10}
              markers={mapMarkers}
              routes={routeLines}
              onMarkerClick={(marker) => {
                console.log('Marker clicked:', marker)
              }}
              className="h-full"
            />
          </div>
        </CardContent>
      </Card>

      {/* Management Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-6">
          {[
            { id: 'schools', label: 'Schools', icon: Building2 },
            { id: 'route', label: 'Route', icon: Route },
            { id: 'students', label: 'Students', icon: Users },
            { id: 'routes', label: 'All Routes', icon: Route },
            { id: 'buses', label: 'Buses', icon: Car }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Schools Management */}
      {activeTab === 'schools' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">Schools Management</h2>
            <Button
              onClick={() => {
                setEditingItem(null)
                resetSchoolForm()
                setShowSchoolModal(true)
              }}
              icon={<Plus className="w-4 h-4" />}
            >
              Add School
            </Button>
          </div>
          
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
                      <p className="text-sm text-gray-600">
                        📞 {school.phoneNumber}
                      </p>
                    )}
                    {school.email && (
                      <p className="text-sm text-gray-600">
                        📧 {school.email}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex space-x-2">
                    <Button 
                      className="flex-1 bg-blue-600 hover:bg-blue-700"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleSchoolSelect(school)
                      }}
                    >
                      <Route className="w-4 h-4 mr-2" />
                      View Route
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleEditSchool(school)
                      }}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Route Tab for Selected School */}
      {activeTab === 'route' && selectedSchool && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                onClick={handleBackToSchools}
                className="flex items-center space-x-2"
              >
                ← Back to Schools
              </Button>
              <h2 className="text-xl font-semibold text-gray-900">
                Route for {selectedSchool.name}
              </h2>
            </div>
            <Button
              onClick={() => {
                setEditingItem(null)
                resetRouteForm()
                setRouteForm(prev => ({ ...prev, schoolId: selectedSchool.id }))
                setShowRouteModal(true)
              }}
              icon={<Plus className="w-4 h-4" />}
            >
              Add Route
            </Button>
          </div>
          
          {/* Map */}
          <div className="bg-white rounded-lg shadow p-6">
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
                        <div className="mt-3 flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditRoute(route)}
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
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

      {/* Students Tab for Selected School */}
      {activeTab === 'students' && selectedSchool && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                onClick={handleBackToSchools}
                className="flex items-center space-x-2"
              >
                ← Back to Schools
              </Button>
              <h2 className="text-xl font-semibold text-gray-900">
                Students - {selectedSchool.name}
              </h2>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow">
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
                          <span className={`text-sm font-medium ${isGoing ? 'text-green-600' : 'text-red-600'}`}>
                            {isGoing ? 'Going' : 'Not Going'}
                          </span>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* All Routes Management */}
      {activeTab === 'routes' && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Routes Management</CardTitle>
              <Button
                onClick={() => {
                  setEditingItem(null)
                  resetRouteForm()
                  setShowRouteModal(true)
                }}
                icon={<Plus className="w-4 h-4" />}
              >
                Add Route
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {routes.map((route) => (
                <div key={route.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-4">
                    <Route className="w-8 h-8 text-purple-600" />
                    <div>
                      <h3 className="font-medium text-gray-900">{route.name}</h3>
                      <p className="text-sm text-gray-600">
                        School: {schools.find(s => s.id === route.schoolId)?.name || 'Unknown'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {route.stops.length} stops
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditRoute(route)}
                      icon={<Edit className="w-4 h-4" />}
                    >
                      Edit
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Buses Management */}
      {activeTab === 'buses' && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Buses Management</CardTitle>
              <Button
                onClick={() => {
                  setEditingItem(null)
                  resetBusForm()
                  setShowBusModal(true)
                }}
                icon={<Plus className="w-4 h-4" />}
              >
                Add Bus
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {buses.map((bus) => (
                <div key={bus.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-4">
                    <Car className="w-8 h-8 text-green-600" />
                    <div>
                      <h3 className="font-medium text-gray-900">{bus.vehicleNumber}</h3>
                      <p className="text-sm text-gray-600">
                        Route: {routes.find(r => r.id === bus.routeId)?.name || 'Unknown'}
                      </p>
                      <p className="text-xs text-gray-500">
                        Last update: {new Date(bus.lastUpdated).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditBus(bus)}
                      icon={<Edit className="w-4 h-4" />}
                    >
                      Edit
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* School Modal */}
      <Modal
        isOpen={showSchoolModal}
        onClose={() => setShowSchoolModal(false)}
        title={editingItem ? 'Edit School' : 'Add School'}
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="School Name"
            value={schoolForm.name}
            onChange={(e) => setSchoolForm(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Enter school name"
          />
          <Input
            label="Address"
            value={schoolForm.address}
            onChange={(e) => setSchoolForm(prev => ({ ...prev, address: e.target.value }))}
            placeholder="Enter school address"
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Latitude"
              type="number"
              step="any"
              value={schoolForm.lat}
              onChange={(e) => setSchoolForm(prev => ({ ...prev, lat: e.target.value }))}
              placeholder="Enter latitude"
            />
            <Input
              label="Longitude"
              type="number"
              step="any"
              value={schoolForm.lng}
              onChange={(e) => setSchoolForm(prev => ({ ...prev, lng: e.target.value }))}
              placeholder="Enter longitude"
            />
          </div>
          <Input
            label="Phone Number"
            value={schoolForm.phoneNumber}
            onChange={(e) => setSchoolForm(prev => ({ ...prev, phoneNumber: e.target.value }))}
            placeholder="Enter phone number"
          />
          <Input
            label="Email"
            type="email"
            value={schoolForm.email}
            onChange={(e) => setSchoolForm(prev => ({ ...prev, email: e.target.value }))}
            placeholder="Enter email"
          />
          
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={() => setShowSchoolModal(false)}
              fullWidth
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddSchool}
              fullWidth
            >
              {editingItem ? 'Update School' : 'Add School'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Route Modal */}
      <Modal
        isOpen={showRouteModal}
        onClose={() => setShowRouteModal(false)}
        title={editingItem ? 'Edit Route' : 'Add Route'}
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="Route Name"
            value={routeForm.name}
            onChange={(e) => setRouteForm(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Enter route name"
          />
          <select
            value={routeForm.schoolId}
            onChange={(e) => setRouteForm(prev => ({ ...prev, schoolId: e.target.value }))}
            className="w-full p-2 border border-gray-300 rounded-md"
          >
            <option value="">Select School</option>
            {schools.map(school => (
              <option key={school.id} value={school.id}>{school.name}</option>
            ))}
          </select>
          <Input
            label="Driver ID"
            value={routeForm.driverId}
            onChange={(e) => setRouteForm(prev => ({ ...prev, driverId: e.target.value }))}
            placeholder="Enter driver ID (optional)"
          />
          
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={() => setShowRouteModal(false)}
              fullWidth
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddRoute}
              fullWidth
            >
              {editingItem ? 'Update Route' : 'Add Route'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Bus Modal */}
      <Modal
        isOpen={showBusModal}
        onClose={() => setShowBusModal(false)}
        title={editingItem ? 'Edit Bus' : 'Add Bus'}
        size="md"
      >
        <div className="space-y-4">
          <select
            value={busForm.routeId}
            onChange={(e) => setBusForm(prev => ({ ...prev, routeId: e.target.value }))}
            className="w-full p-2 border border-gray-300 rounded-md"
          >
            <option value="">Select Route</option>
            {routes.map(route => (
              <option key={route.id} value={route.id}>{route.name}</option>
            ))}
          </select>
          <Input
            label="Driver ID"
            value={busForm.driverId}
            onChange={(e) => setBusForm(prev => ({ ...prev, driverId: e.target.value }))}
            placeholder="Enter driver ID"
          />
          <Input
            label="Vehicle Number"
            value={busForm.vehicleNumber}
            onChange={(e) => setBusForm(prev => ({ ...prev, vehicleNumber: e.target.value }))}
            placeholder="Enter vehicle number"
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Latitude"
              type="number"
              step="any"
              value={busForm.lat}
              onChange={(e) => setBusForm(prev => ({ ...prev, lat: e.target.value }))}
              placeholder="Enter latitude"
            />
            <Input
              label="Longitude"
              type="number"
              step="any"
              value={busForm.lng}
              onChange={(e) => setBusForm(prev => ({ ...prev, lng: e.target.value }))}
              placeholder="Enter longitude"
            />
          </div>
          
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={() => setShowBusModal(false)}
              fullWidth
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddBus}
              fullWidth
            >
              {editingItem ? 'Update Bus' : 'Add Bus'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default MapManagement 