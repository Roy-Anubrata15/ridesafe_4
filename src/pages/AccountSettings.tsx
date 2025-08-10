import { useState, useEffect } from 'react'
import { 
  User, 
   
  BookOpen, 
  
  ArrowLeft,
  Edit3,
  Shield,
  CheckCircle,
  AlertCircle,
  Send,
  Clock,
  FileText
} from 'lucide-react'

import { useUserData } from '../contexts/UserDataContext'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'



interface ChangeRequest {
  id: string
  field: string
  oldValue: string
  newValue: string
  status: 'pending' | 'approved' | 'rejected'
  requestDate: Date
  adminResponse?: string
  responseDate?: Date
}

const AccountSettings = () => {
  const { student, updateEditableData } = useUserData()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isRequestingChanges, setIsRequestingChanges] = useState(false)

  // Early return if student is not available
  if (!student) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading student data...</p>
        </div>
      </div>
    )
  }

  const [editableData, setEditableData] = useState({
    guardianName: student?.guardianName || '',
    guardianPhone: student?.guardianPhone || '',
    alternatePhone: student?.alternatePhone || '',
    guardianEmail: student?.guardianEmail || ''
  })

  // Sync editableData when student data changes
  useEffect(() => {
    if (student) {
      setEditableData({
        guardianName: student.guardianName || '',
        guardianPhone: student.guardianPhone || '',
        alternatePhone: student.alternatePhone || '',
        guardianEmail: student.guardianEmail || ''
      })
    }
  }, [student?.guardianName, student?.guardianPhone, student?.alternatePhone, student?.guardianEmail])

  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([
    {
      id: '1',
      field: 'Guardian Phone',
      oldValue: '+91 98765 43210',
      newValue: '+91 98765 43211',
      status: 'pending',
      requestDate: new Date('2024-01-15')
    },
    {
      id: '2',
      field: 'Pickup Location',
      oldValue: 'Home Address',
      newValue: 'New Pickup Location',
      status: 'approved',
      requestDate: new Date('2024-01-10'),
      adminResponse: 'Location updated successfully',
      responseDate: new Date('2024-01-12')
    }
  ])

  const handleSave = async () => {
    setLoading(true)
    try {
      await updateEditableData(editableData)
      setIsEditing(false)
      toast.success('Settings updated successfully!')
    } catch (error) {
      toast.error('Failed to update settings')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    if (student) {
      setEditableData({
        guardianName: student.guardianName || '',
        guardianPhone: student.guardianPhone || '',
        alternatePhone: student.alternatePhone || '',
        guardianEmail: student.guardianEmail || ''
      })
    }
    setIsEditing(false)
  }

  const handleRequestChanges = async () => {
    setLoading(true)
    try {
      // Find changed fields
      const changes = []
      
      if (editableData.guardianName !== student.guardianName) {
        changes.push({
          field: 'Guardian Name',
          oldValue: student.guardianName,
          newValue: editableData.guardianName
        })
      }
      
      if (editableData.guardianPhone !== student.guardianPhone) {
        changes.push({
          field: 'Guardian Phone',
          oldValue: student.guardianPhone,
          newValue: editableData.guardianPhone
        })
      }
      
      if (editableData.alternatePhone !== (student.alternatePhone || '')) {
        changes.push({
          field: 'Alternate Phone',
          oldValue: student.alternatePhone || '',
          newValue: editableData.alternatePhone
        })
      }
      
      if (editableData.guardianEmail !== student.guardianEmail) {
        changes.push({
          field: 'Guardian Email',
          oldValue: student.guardianEmail,
          newValue: editableData.guardianEmail
        })
      }

      // Create change requests
      for (const change of changes) {
        const newRequest: ChangeRequest = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          field: change.field,
          oldValue: change.oldValue,
          newValue: String(change.newValue),
          status: 'pending',
          requestDate: new Date()
        }
        setChangeRequests(prev => [...prev, newRequest])
      }

      setIsRequestingChanges(false)
      toast.success('Change requests submitted successfully!')
    } catch (error) {
      toast.error('Failed to submit change requests')
    } finally {
      setLoading(false)
    }
  }

  const handleCancelChanges = () => {
    setEditableData({
      guardianName: student.guardianName,
      guardianPhone: student.guardianPhone,
      alternatePhone: student.alternatePhone || '',
      guardianEmail: student.guardianEmail
    })
    setIsRequestingChanges(false)
  }

  const getAdmissionStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'text-green-600 bg-green-100'
      case 'pending': return 'text-yellow-600 bg-yellow-100'
      case 'rejected': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getAdmissionStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle className="w-4 h-4" />
      case 'pending': return <Clock className="w-4 h-4" />
      case 'rejected': return <AlertCircle className="w-4 h-4" />
      default: return <FileText className="w-4 h-4" />
    }
  }

  const getRequestStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'text-green-600 bg-green-100'
      case 'pending': return 'text-yellow-600 bg-yellow-100'
      case 'rejected': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <button
                onClick={() => navigate('/dashboard')}
                className="mr-4 p-2 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <User className="w-8 h-8 text-blue-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">Account Settings</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Account Information */}
          <div className="lg:col-span-2 space-y-6">
            {/* Personal Information */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-medium text-gray-900">Personal Information</h2>
                  {!isEditing && !isRequestingChanges && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center space-x-2 px-3 py-1 text-sm text-blue-600 hover:text-blue-700 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="px-6 py-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Name</label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editableData.guardianName}
                        onChange={(e) => setEditableData(prev => ({ ...prev, guardianName: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    ) : (
                      <p className="text-sm text-gray-900">{student.guardianName}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Phone</label>
                    {isEditing ? (
                      <input
                        type="tel"
                        value={editableData.guardianPhone}
                        onChange={(e) => setEditableData(prev => ({ ...prev, guardianPhone: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    ) : (
                      <p className="text-sm text-gray-900">{student.guardianPhone}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Alternate Phone</label>
                    {isEditing ? (
                      <input
                        type="tel"
                        value={editableData.alternatePhone}
                        onChange={(e) => setEditableData(prev => ({ ...prev, alternatePhone: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    ) : (
                      <p className="text-sm text-gray-900">{student.alternatePhone || 'Not provided'}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Email</label>
                    {isEditing ? (
                      <input
                        type="email"
                        value={editableData.guardianEmail}
                        onChange={(e) => setEditableData(prev => ({ ...prev, guardianEmail: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    ) : (
                      <p className="text-sm text-gray-900">{student.guardianEmail}</p>
                    )}
                  </div>
                </div>
                
                {isEditing && (
                  <div className="flex items-center justify-end space-x-3 mt-6">
                    <button
                      onClick={handleCancel}
                      className="px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => setIsRequestingChanges(true)}
                      className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors"
                    >
                      Request Changes
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={loading}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                      {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                )}

                {isRequestingChanges && (
                  <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-start">
                      <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 mr-3" />
                      <div>
                        <h3 className="text-sm font-medium text-yellow-800">Request Changes</h3>
                        <p className="text-sm text-yellow-700 mt-1">
                          Your changes will be reviewed by an administrator before being applied.
                        </p>
                        <div className="flex items-center space-x-3 mt-3">
                          <button
                            onClick={handleRequestChanges}
                            disabled={loading}
                            className="px-3 py-1 text-sm bg-yellow-600 text-white rounded hover:bg-yellow-700 transition-colors disabled:opacity-50"
                          >
                            {loading ? 'Submitting...' : 'Submit Request'}
                          </button>
                          <button
                            onClick={handleCancelChanges}
                            className="px-3 py-1 text-sm text-yellow-600 hover:text-yellow-700 transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Admission Information */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Admission Information</h2>
              </div>
              <div className="px-6 py-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Student Name</label>
                    <p className="text-sm text-gray-900">{student.name}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
                    <p className="text-sm text-gray-900">{student.class}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">School</label>
                    <p className="text-sm text-gray-900">{student.school}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Amount</label>
                    <p className="text-sm text-gray-900">₹{student.monthlyAmount.toLocaleString()}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Pickup Location</label>
                    <p className="text-sm text-gray-900">{student.pickupLocation}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Drop Location</label>
                    <p className="text-sm text-gray-900">{student.dropLocation}</p>
                  </div>
                </div>
                
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Admission Status</label>
                  <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getAdmissionStatusColor(student.admissionStatus)}`}>
                    {getAdmissionStatusIcon(student.admissionStatus)}
                    <span className="ml-2 capitalize">{student.admissionStatus}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Change Requests */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Change Requests</h2>
              </div>
              <div className="px-6 py-4">
                {changeRequests.length === 0 ? (
                  <p className="text-sm text-gray-500">No change requests found.</p>
                ) : (
                  <div className="space-y-4">
                    {changeRequests.map((request) => (
                      <div key={request.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-sm font-medium text-gray-900">{request.field}</h3>
                          <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getRequestStatusColor(request.status)}`}>
                            <span className="capitalize">{request.status}</span>
                          </div>
                        </div>
                        <div className="text-sm text-gray-600 space-y-1">
                          <div className="flex items-center">
                            <span className="text-red-600 line-through mr-2">{request.oldValue}</span>
                            <span className="text-gray-400">→</span>
                            <span className="text-green-600 font-medium ml-2">{request.newValue}</span>
                          </div>
                          <div className="flex items-center text-xs text-gray-500">
                            <Clock className="w-3 h-3 mr-1" />
                            <span>Requested on {request.requestDate.toLocaleDateString()}</span>
                          </div>
                          {request.adminResponse && (
                            <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                              <span className="font-medium">Admin Response:</span> {request.adminResponse}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Quick Actions */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Quick Actions</h2>
              </div>
              <div className="px-6 py-4 space-y-3">
                <button className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                  <Send className="w-4 h-4 mr-2" />
                  <span>Contact Support</span>
                </button>
                <button className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                  <Shield className="w-4 h-4 mr-2" />
                  <span>Privacy Settings</span>
                </button>
                <button className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                  <BookOpen className="w-4 h-4 mr-2" />
                  <span>View Documents</span>
                </button>
              </div>
            </div>

            {/* Account Status */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Account Status</h2>
              </div>
              <div className="px-6 py-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Email Verified</span>
                  <CheckCircle className="w-4 h-4 text-green-600" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Account Active</span>
                  <CheckCircle className="w-4 h-4 text-green-600" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Last Login</span>
                  <span className="text-sm text-gray-900">Today</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default AccountSettings 