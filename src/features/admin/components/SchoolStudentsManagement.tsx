import React, { useState, useEffect } from 'react'
import { 
  Users, 
  Search, 
  Filter, 
  Edit, 
  Eye, 
  Phone, 
  Mail, 
  MapPin,
  Calendar,
  GraduationCap,
  DollarSign,
  Building2,
  FileText
} from 'lucide-react'
import { Button, Card, CardHeader, CardTitle, CardContent, Modal, Input } from '../../../shared/components/ui'
import { SchoolStudent, School, SearchFilters, AdmissionForm } from '../types/admin'
import { 
  getStudentsBySchool, 
  updateStudentDetails, 
  getStudentAdmissionForm,
  subscribeToSchoolStudents 
} from '../services/schoolStudentsService'
import toast from 'react-hot-toast'

interface SchoolStudentsManagementProps {
  selectedSchool?: School
}

export const SchoolStudentsManagement: React.FC<SchoolStudentsManagementProps> = ({ selectedSchool }) => {
  const [students, setStudents] = useState<SchoolStudent[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showAdmissionModal, setShowAdmissionModal] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<SchoolStudent | null>(null)
  const [selectedAdmissionForm, setSelectedAdmissionForm] = useState<AdmissionForm | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterClass, setFilterClass] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [activeTab, setActiveTab] = useState<string>('all')

  // Form state for editing students
  const [formData, setFormData] = useState({
    studentName: '',
    studentClass: '',
    guardianName: '',
    guardianPhone: '',
    alternatePhone: '',
    pickupLocation: '',
    dropLocation: '',
    monthlyAmount: 0
  })

  useEffect(() => {
    if (selectedSchool && selectedSchool.id) {
      loadStudents(selectedSchool.id)
      // Set up real-time subscription
      const unsubscribe = subscribeToSchoolStudents(selectedSchool.id, (updatedStudents) => {
        setStudents(updatedStudents)
      })
      
      return () => unsubscribe()
    }
  }, [selectedSchool])

  const loadStudents = async (schoolId: string) => {
    setLoading(true)
    try {
      const realStudents = await getStudentsBySchool(schoolId)
      setStudents(realStudents)
    } catch (error) {
      console.error('Error loading students:', error)
      toast.error('Failed to load students')
    } finally {
      setLoading(false)
    }
  }

  const handleEditStudent = async () => {
    if (!selectedStudent) return

    try {
      // Validate form data
      if (!formData.studentName || !formData.guardianName || !formData.guardianPhone) {
        toast.error('Please fill in all required fields')
        return
      }

      // Update student using real service
      const success = await updateStudentDetails(selectedStudent.id, {
        studentName: formData.studentName,
        studentClass: formData.studentClass,
        guardianName: formData.guardianName,
        guardianPhone: formData.guardianPhone,
        alternatePhone: formData.alternatePhone,
        pickupLocation: formData.pickupLocation,
        dropLocation: formData.dropLocation,
        monthlyAmount: formData.monthlyAmount
      })

      if (success) {
        setShowEditModal(false)
        setSelectedStudent(null)
        resetForm()
        toast.success('Student updated successfully!')
      } else {
        toast.error('Failed to update student')
      }
    } catch (error) {
      console.error('Error updating student:', error)
      toast.error('Failed to update student')
    }
  }

  const resetForm = () => {
    setFormData({
      studentName: '',
      studentClass: '',
      guardianName: '',
      guardianPhone: '',
      alternatePhone: '',
      pickupLocation: '',
      dropLocation: '',
      monthlyAmount: 0
    })
  }

  const openEditModal = (student: SchoolStudent) => {
    setSelectedStudent(student)
    setFormData({
      studentName: student.studentName,
      studentClass: student.studentClass,
      guardianName: student.guardianName,
      guardianPhone: student.guardianPhone,
      alternatePhone: student.alternatePhone,
      pickupLocation: student.pickupLocation,
      dropLocation: student.dropLocation,
      monthlyAmount: student.monthlyAmount
    })
    setShowEditModal(true)
  }

  const openAdmissionModal = async (student: SchoolStudent) => {
    try {
      const admissionForm = await getStudentAdmissionForm(student.id)
      if (admissionForm) {
        setSelectedAdmissionForm(admissionForm)
        setShowAdmissionModal(true)
      } else {
        toast.error('Admission form not found')
      }
    } catch (error) {
      console.error('Error loading admission form:', error)
      toast.error('Failed to load admission form')
    }
  }

  // Get unique classes for tabs
  const uniqueClasses = Array.from(new Set(students.map(student => student.studentClass))).sort()

  // Filter students based on search and filters
  const filteredStudents = students.filter(student => {
    const matchesSearch = searchTerm === '' || 
      student.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.guardianName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.guardianPhone.includes(searchTerm) ||
      student.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.pickupLocation.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesClass = filterClass === 'all' || student.studentClass === filterClass
    const matchesStatus = filterStatus === 'all' || student.admissionStatus === filterStatus
    const matchesTab = activeTab === 'all' || student.studentClass === activeTab
    
    return matchesSearch && matchesClass && matchesStatus && matchesTab
  })

  // Group students by class for tab display
  const studentsByClass = uniqueClasses.reduce((acc, className) => {
    acc[className] = students.filter(student => student.studentClass === className)
    return acc
  }, {} as { [key: string]: SchoolStudent[] })

  if (!selectedSchool) {
    return (
      <div className="text-center py-8">
        <Building2 className="w-16 h-16 mx-auto mb-4 text-gray-300" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No School Selected</h3>
        <p className="text-gray-600 mb-4">Please select a school from the Schools tab to view its students.</p>
        <Button onClick={() => window.history.back()}>
          Go Back to Schools
        </Button>
      </div>
    )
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.history.back()}
              icon={<Building2 className="w-4 h-4" />}
            >
              Back to Schools
            </Button>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            {selectedSchool ? `${selectedSchool.name} - Students` : 'All Students'}
          </h2>
          <p className="text-gray-600">
            Manage students and their details
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-600">
            Total: {students.length} students
          </span>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search students by name, guardian, phone, or location..."
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={filterClass}
                onChange={(e) => setFilterClass(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Classes</option>
                {uniqueClasses.map(className => (
                  <option key={className} value={className}>{className}</option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Class Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-6 overflow-x-auto">
          <button
            onClick={() => setActiveTab('all')}
            className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
              activeTab === 'all'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            All Students ({students.length})
          </button>
          {uniqueClasses.map(className => (
            <button
              key={className}
              onClick={() => setActiveTab(className)}
              className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                activeTab === className
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {className} ({studentsByClass[className]?.length || 0})
            </button>
          ))}
        </nav>
      </div>

      {/* Students List */}
      <div className="space-y-4">
        {filteredStudents.map((student) => (
          <Card key={student.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
                <div className="flex-1">
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <Users className="w-6 h-6 text-blue-600" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="text-lg font-medium text-gray-900">{student.studentName}</h3>
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {student.studentClass}
                        </span>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          student.admissionStatus === 'approved' ? 'bg-green-100 text-green-800' :
                          student.admissionStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {student.admissionStatus.charAt(0).toUpperCase() + student.admissionStatus.slice(1)}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <Users className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-600">{student.guardianName}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Phone className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-600">{student.guardianPhone}</span>
                          </div>
                          {student.alternatePhone && (
                            <div className="flex items-center space-x-2">
                              <Phone className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-600">{student.alternatePhone}</span>
                            </div>
                          )}
                        </div>
                        
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <MapPin className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-600">{student.pickupLocation}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <MapPin className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-600">{student.dropLocation}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Mail className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-600">{student.userEmail}</span>
                          </div>
                        </div>
                        
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <DollarSign className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-600">₹{student.monthlyAmount}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-600">
                              {student.admissionDate.toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openAdmissionModal(student)}
                    icon={<FileText className="w-4 h-4" />}
                  >
                    View Form
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditModal(student)}
                    icon={<Edit className="w-4 h-4" />}
                  >
                    Edit
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredStudents.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No students found</p>
        </div>
      )}

      {/* Edit Student Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Student Details"
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Student Name *"
              value={formData.studentName}
              onChange={(e) => setFormData(prev => ({ ...prev, studentName: e.target.value }))}
              placeholder="Enter student name"
            />
            <Input
              label="Class *"
              value={formData.studentClass}
              onChange={(e) => setFormData(prev => ({ ...prev, studentClass: e.target.value }))}
              placeholder="Enter class"
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Guardian Name *"
              value={formData.guardianName}
              onChange={(e) => setFormData(prev => ({ ...prev, guardianName: e.target.value }))}
              placeholder="Enter guardian name"
            />
            <Input
              label="Guardian Phone *"
              value={formData.guardianPhone}
              onChange={(e) => setFormData(prev => ({ ...prev, guardianPhone: e.target.value }))}
              placeholder="Enter guardian phone"
            />
          </div>
          
          <Input
            label="Alternate Phone"
            value={formData.alternatePhone}
            onChange={(e) => setFormData(prev => ({ ...prev, alternatePhone: e.target.value }))}
            placeholder="Enter alternate phone"
          />
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Pickup Location"
              value={formData.pickupLocation}
              onChange={(e) => setFormData(prev => ({ ...prev, pickupLocation: e.target.value }))}
              placeholder="Enter pickup location"
            />
            <Input
              label="Drop Location"
              value={formData.dropLocation}
              onChange={(e) => setFormData(prev => ({ ...prev, dropLocation: e.target.value }))}
              placeholder="Enter drop location"
            />
          </div>
          
          <Input
            label="Monthly Amount (₹)"
            type="number"
            value={formData.monthlyAmount}
            onChange={(e) => setFormData(prev => ({ ...prev, monthlyAmount: parseInt(e.target.value) || 0 }))}
            placeholder="Enter monthly amount"
          />
          
          <div className="flex space-x-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowEditModal(false)
                setSelectedStudent(null)
                resetForm()
              }}
              fullWidth
            >
              Cancel
            </Button>
            <Button onClick={handleEditStudent} fullWidth>
              Update Student
            </Button>
          </div>
        </div>
      </Modal>

      {/* Admission Form Modal */}
      <Modal
        isOpen={showAdmissionModal}
        onClose={() => setShowAdmissionModal(false)}
        title="Student Admission Form"
        size="xl"
      >
        {selectedAdmissionForm && (
          <div className="space-y-6">
            {/* Student Information */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Student Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Student Name</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.studentName}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Class</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.studentClass}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">School</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.schoolName}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Monthly Amount</label>
                  <p className="mt-1 text-sm text-gray-900">₹{selectedAdmissionForm.monthlyAmount?.toLocaleString()}</p>
                </div>
              </div>
            </div>

            {/* Guardian Information */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Guardian Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Guardian Name</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.guardianName}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Guardian Email</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.guardianEmail}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Guardian Phone</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.guardianPhone}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Alternate Phone</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.alternatePhone || 'Not provided'}</p>
                </div>
              </div>
            </div>

            {/* Location Information */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Location Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Pickup Location</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.pickupLocation}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Drop Location</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.dropLocation}</p>
                </div>
              </div>
            </div>

            {/* Additional Information */}
            {(selectedAdmissionForm.emergencyContact || selectedAdmissionForm.medicalConditions || selectedAdmissionForm.specialRequirements) && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Additional Information</h3>
                <div className="space-y-4">
                  {selectedAdmissionForm.emergencyContact && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Emergency Contact</label>
                      <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.emergencyContact}</p>
                    </div>
                  )}
                  {selectedAdmissionForm.medicalConditions && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Medical Conditions</label>
                      <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.medicalConditions}</p>
                    </div>
                  )}
                  {selectedAdmissionForm.specialRequirements && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Special Requirements</label>
                      <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.specialRequirements}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Form Status */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Form Status</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    selectedAdmissionForm.status === 'approved' ? 'bg-green-100 text-green-800' :
                    selectedAdmissionForm.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {selectedAdmissionForm.status.charAt(0).toUpperCase() + selectedAdmissionForm.status.slice(1)}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Submitted Date</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.submittedAt.toLocaleDateString()}</p>
                </div>
                {selectedAdmissionForm.reviewedAt && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Reviewed Date</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.reviewedAt.toLocaleDateString()}</p>
                  </div>
                )}
                {selectedAdmissionForm.reviewedBy && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Reviewed By</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.reviewedBy}</p>
                  </div>
                )}
              </div>
              {selectedAdmissionForm.adminResponse && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700">Admin Response</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedAdmissionForm.adminResponse}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4">
              <Button
                variant="outline"
                onClick={() => setShowAdmissionModal(false)}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
} 