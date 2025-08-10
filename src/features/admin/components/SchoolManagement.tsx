import React, { useState, useEffect } from 'react'
import { 
  Building2, 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  Phone, 
  Mail, 
  MapPin,
  Calendar,
  Search,

  RefreshCw
} from 'lucide-react'
import { Button, Card, CardHeader, CardTitle, CardContent, Modal, Input } from '../../../shared/components/ui'
import { School } from '../types/admin'
import { 
  getAllSchools, 
  createSchool, 
  updateSchool, 
  deleteSchool, 
  toggleSchoolStatus,
  subscribeToSchools,
  calculateAndUpdateAllSchoolStudentCounts
} from '../services/schoolService'
import toast from 'react-hot-toast'

interface SchoolManagementProps {
  onSchoolSelect?: (school: School) => void
  onViewStudents?: (school: School) => void
}

export const SchoolManagement: React.FC<SchoolManagementProps> = ({ onSchoolSelect, onViewStudents }) => {
  const [schools, setSchools] = useState<School[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all')

  // Form state for adding/editing schools
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phoneNumber: '',
    email: '',
    alternateEmail: '',
    serviceEstablished: '',
    photos: [] as string[]
  })

  useEffect(() => {
    loadSchools()
  }, [])

  const loadSchools = async () => {
    setLoading(true)
    try {
      // First, calculate and update all school student counts
      await calculateAndUpdateAllSchoolStudentCounts()
      
      // Then load the updated schools
      const realSchools = await getAllSchools()
      setSchools(realSchools)
    } catch (error) {
      console.error('Error loading schools:', error)
      toast.error('Failed to load schools')
    } finally {
      setLoading(false)
    }
  }

  // Set up real-time subscription
  useEffect(() => {
    const unsubscribe = subscribeToSchools((updatedSchools) => {
      setSchools(updatedSchools)
    })
    
    return () => unsubscribe()
  }, [])

  const handleAddSchool = async () => {
    try {
      // Validate form data
      if (!formData.name || !formData.address || !formData.phoneNumber || !formData.email) {
        toast.error('Please fill in all required fields')
        return
      }

      // Create school using service
      await createSchool({
        ...formData,
        isActive: true,
        createdBy: 'admin'
      })

      setShowAddModal(false)
      resetForm()
      toast.success('School added successfully!')
    } catch (error) {
      console.error('Error adding school:', error)
      toast.error('Failed to add school')
    }
  }

  const handleEditSchool = async () => {
    if (!selectedSchool) return

    try {
      // Validate form data
      if (!formData.name || !formData.address || !formData.phoneNumber || !formData.email) {
        toast.error('Please fill in all required fields')
        return
      }

      // Update school using service
      await updateSchool(selectedSchool.id, formData)

      setShowEditModal(false)
      setSelectedSchool(null)
      resetForm()
      toast.success('School updated successfully!')
    } catch (error) {
      console.error('Error updating school:', error)
      toast.error('Failed to update school')
    }
  }

  const handleDeleteSchool = async (schoolId: string) => {
    if (!confirm('Are you sure you want to delete this school? This action cannot be undone.')) {
      return
    }

    try {
      // Delete school using service
      await deleteSchool(schoolId)
      // Refresh student counts after deletion
      await calculateAndUpdateAllSchoolStudentCounts()
      toast.success('School deleted successfully!')
    } catch (error) {
      console.error('Error deleting school:', error)
      toast.error('Failed to delete school')
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      address: '',
      phoneNumber: '',
      email: '',
      alternateEmail: '',
      serviceEstablished: '',
      photos: []
    })
  }

  const openEditModal = (school: School) => {
    setSelectedSchool(school)
    setFormData({
      name: school.name,
      address: school.address,
      phoneNumber: school.phoneNumber,
      email: school.email,
      alternateEmail: school.alternateEmail,
      serviceEstablished: school.serviceEstablished,
      photos: school.photos
    })
    setShowEditModal(true)
  }

  const handleToggleStatus = async (schoolId: string, isActive: boolean) => {
    try {
      await toggleSchoolStatus(schoolId, isActive)
      toast.success(`School ${isActive ? 'enabled' : 'disabled'} successfully!`)
    } catch (error) {
      console.error('Error toggling school status:', error)
      toast.error('Failed to toggle school status')
    }
  }

  const handleRefreshStudentCounts = async () => {
    try {
      setLoading(true)
      await calculateAndUpdateAllSchoolStudentCounts()
      toast.success('Student counts synchronized successfully!')
    } catch (error) {
      console.error('Error refreshing student counts:', error)
      toast.error('Failed to sync student counts')
    } finally {
      setLoading(false)
    }
  }

  const filteredSchools = schools.filter(school => {
    const matchesSearch = school.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         school.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         school.phoneNumber.includes(searchTerm) ||
                         school.email.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesFilter = filterActive === 'all' || 
                         (filterActive === 'active' && school.isActive) ||
                         (filterActive === 'inactive' && !school.isActive)
    
    return matchesSearch && matchesFilter
  })

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">School Management</h2>
          <p className="text-gray-600">Manage schools and their details</p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={handleRefreshStudentCounts} 
            icon={<RefreshCw className="w-4 h-4" />}
            disabled={loading}
          >
            {loading ? 'Syncing...' : 'Sync Counts'}
          </Button>
          <Button onClick={() => setShowAddModal(true)} icon={<Plus className="w-4 h-4" />}>
            Add School
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search schools by name, address, or principal..."
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={filterActive === 'all' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setFilterActive('all')}
              >
                All
              </Button>
              <Button
                variant={filterActive === 'active' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setFilterActive('active')}
              >
                Active
              </Button>
              <Button
                variant={filterActive === 'inactive' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setFilterActive('inactive')}
              >
                Inactive
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Schools Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSchools.map((school) => (
          <Card key={school.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <Building2 className="w-8 h-8 text-blue-600" />
                                     <div>
                     <CardTitle className="text-lg">{school.name}</CardTitle>
                     <p className="text-sm text-gray-600">{school.address}</p>
                   </div>
                </div>
                <div className="flex space-x-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditModal(school)}
                    icon={<Edit className="w-4 h-4" />}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteSchool(school.id)}
                    icon={<Trash2 className="w-4 h-4" />}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-sm">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-600">{school.address}</span>
                </div>
                <div className="flex items-center space-x-2 text-sm">
                  <Phone className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-600">{school.phoneNumber}</span>
                </div>
                <div className="flex items-center space-x-2 text-sm">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-600">{school.email}</span>
                </div>
                {school.alternateEmail && (
                  <div className="flex items-center space-x-2 text-sm">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">{school.alternateEmail}</span>
                  </div>
                )}
                <div className="flex items-center space-x-2 text-sm">
                  <Users className="w-4 h-4 text-blue-500" />
                  <span className="font-semibold text-blue-600">{school.totalStudents} students</span>
                </div>
                {school.serviceEstablished && (
                  <div className="flex items-center space-x-2 text-sm">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">Service: {school.serviceEstablished}</span>
                  </div>
                )}
              </div>
              
                             <div className="pt-2 border-t flex items-center justify-between">
                 <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                   school.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                 }`}>
                   {school.isActive ? 'Active' : 'Inactive'}
                 </span>
                 <Button
                   variant="outline"
                   size="sm"
                   onClick={() => handleToggleStatus(school.id, !school.isActive)}
                   className="text-xs"
                 >
                   {school.isActive ? 'Disable' : 'Enable'}
                 </Button>
               </div>

              <div className="flex space-x-2">
                {onSchoolSelect && (
                  <Button
                    variant="outline"
                    fullWidth
                    onClick={() => onSchoolSelect(school)}
                  >
                    View Details
                  </Button>
                )}
                {onViewStudents && (
                  <Button
                    variant="outline"
                    fullWidth
                    onClick={() => onViewStudents(school)}
                  >
                    View Students
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredSchools.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Building2 className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No schools found</p>
        </div>
      )}

      {/* Add School Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New School"
        size="lg"
      >
        <div className="space-y-4">
          <Input
            label="School Name *"
            value={formData.name}
            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Enter school name"
          />
          <Input
            label="Address *"
            value={formData.address}
            onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
            placeholder="Enter school address"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Phone Number *"
              value={formData.phoneNumber}
              onChange={(e) => setFormData(prev => ({ ...prev, phoneNumber: e.target.value }))}
              placeholder="Enter phone number"
            />
            <Input
              label="Email *"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              placeholder="Enter email address"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Alternate Email"
              type="email"
              value={formData.alternateEmail}
              onChange={(e) => setFormData(prev => ({ ...prev, alternateEmail: e.target.value }))}
              placeholder="Enter alternate email"
            />
            <Input
              label="Service Established"
              value={formData.serviceEstablished}
              onChange={(e) => setFormData(prev => ({ ...prev, serviceEstablished: e.target.value }))}
              placeholder="Enter service established date"
            />
          </div>
          
          <div className="flex space-x-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowAddModal(false)
                resetForm()
              }}
              fullWidth
            >
              Cancel
            </Button>
            <Button onClick={handleAddSchool} fullWidth>
              Add School
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit School Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit School"
        size="lg"
      >
        <div className="space-y-4">
          <Input
            label="School Name *"
            value={formData.name}
            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Enter school name"
          />
          <Input
            label="Address *"
            value={formData.address}
            onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
            placeholder="Enter school address"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Phone Number *"
              value={formData.phoneNumber}
              onChange={(e) => setFormData(prev => ({ ...prev, phoneNumber: e.target.value }))}
              placeholder="Enter phone number"
            />
            <Input
              label="Email *"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              placeholder="Enter email address"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Alternate Email"
              type="email"
              value={formData.alternateEmail}
              onChange={(e) => setFormData(prev => ({ ...prev, alternateEmail: e.target.value }))}
              placeholder="Enter alternate email"
            />
            <Input
              label="Service Established"
              value={formData.serviceEstablished}
              onChange={(e) => setFormData(prev => ({ ...prev, serviceEstablished: e.target.value }))}
              placeholder="Enter service established date"
            />
          </div>
          
          <div className="flex space-x-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowEditModal(false)
                setSelectedSchool(null)
                resetForm()
              }}
              fullWidth
            >
              Cancel
            </Button>
            <Button onClick={handleEditSchool} fullWidth>
              Update School
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}