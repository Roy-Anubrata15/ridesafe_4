import { useState } from 'react'
import { 
    Bus,
  Calendar,
  DollarSign,
  FileText,
  Settings,
  Home,
  BookOpen,
  Navigation,
  CreditCard,
  Star
} from 'lucide-react'
import { useAuth } from '../shared/contexts/AuthContext'
import { useUserData } from '../shared/contexts/UserDataContext'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

type TabType = 'overview' | 'admission' | 'services' | 'schools' | 'tracking' | 'payments' | 'reviews'

const UserDashboard = () => {
  const { logout } = useAuth()
  const { student, loading } = useUserData()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<TabType>('overview')

  const handleLogout = async () => {
    try {
      await logout()
      toast.success('Logged out successfully!')
      navigate('/login')
    } catch (error) {
      toast.error('Failed to log out')
    }
  }

  const tabs = [
    { id: 'overview' as TabType, label: 'Overview', icon: Home },
    { id: 'admission' as TabType, label: 'Admission', icon: FileText },
    { id: 'services' as TabType, label: 'Services', icon: Bus },
    { id: 'schools' as TabType, label: 'Schools', icon: BookOpen },
    { id: 'tracking' as TabType, label: 'Tracking', icon: Navigation },
    { id: 'payments' as TabType, label: 'Payments', icon: CreditCard },
    { id: 'reviews' as TabType, label: 'Reviews', icon: Star }
  ]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your data...</p>
        </div>
      </div>
    )
  }

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No Data Available</h2>
          <p className="text-gray-600 mb-4">Unable to load your student information.</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Refresh Page
          </button>
        </div>
      </div>
    )
  }

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome back!</h2>
        <p className="text-gray-600">Here's what's happening with your transportation service.</p>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Admission Status</p>
              <p className="text-lg font-semibold text-gray-900 capitalize">{student.admissionStatus}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Bus className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Service Status</p>
              <p className="text-lg font-semibold text-gray-900 capitalize">{student.status}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Monthly Fee</p>
              <p className="text-lg font-semibold text-gray-900">₹{student.monthlyAmount.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Calendar className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Next Payment</p>
              <p className="text-lg font-semibold text-gray-900">Due Soon</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => setActiveTab('tracking')}
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Navigation className="w-6 h-6 text-blue-600 mr-3" />
            <div className="text-left">
              <p className="font-medium text-gray-900">Track Bus</p>
              <p className="text-sm text-gray-600">Real-time location</p>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <CreditCard className="w-6 h-6 text-green-600 mr-3" />
            <div className="text-left">
              <p className="font-medium text-gray-900">Make Payment</p>
              <p className="text-sm text-gray-600">Pay monthly fee</p>
            </div>
          </button>
          <button
            onClick={() => navigate('/account-settings')}
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Settings className="w-6 h-6 text-gray-600 mr-3" />
            <div className="text-left">
              <p className="font-medium text-gray-900">Settings</p>
              <p className="text-sm text-gray-600">Manage account</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  )

  const renderAdmission = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Admission Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-3">Student Details</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-600">Student Name</label>
                <p className="text-gray-900">{student.name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Class</label>
                <p className="text-gray-900">{student.class}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">School</label>
                <p className="text-gray-900">{student.school}</p>
              </div>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-3">Transportation Details</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-600">Pickup Location</label>
                <p className="text-gray-900">{student.pickupLocation}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Drop Location</label>
                <p className="text-gray-900">{student.dropLocation}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Monthly Amount</label>
                <p className="text-gray-900">₹{student.monthlyAmount.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const renderServices = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Transportation Services</h2>
        <div className="space-y-4">
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-gray-900">Daily School Transportation</h3>
                <p className="text-sm text-gray-600">Safe and reliable transportation to and from school</p>
              </div>
              <span className="px-3 py-1 bg-green-100 text-green-800 text-sm font-medium rounded-full">
                Active
              </span>
            </div>
          </div>
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-gray-900">GPS Tracking</h3>
                <p className="text-sm text-gray-600">Real-time bus location tracking</p>
              </div>
              <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                Available
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const renderSchools = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">School Information</h2>
        <div className="space-y-4">
          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="font-medium text-gray-900 mb-2">{student.school}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="font-medium text-gray-600">Address:</label>
                <p className="text-gray-900">123 School Street, City, State</p>
              </div>
              <div>
                <label className="font-medium text-gray-600">Phone:</label>
                <p className="text-gray-900">+91 98765 43210</p>
              </div>
              <div>
                <label className="font-medium text-gray-600">Email:</label>
                <p className="text-gray-900">info@school.com</p>
              </div>
              <div>
                <label className="font-medium text-gray-600">Website:</label>
                <p className="text-gray-900">www.school.com</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const renderTracking = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Bus Tracking</h2>
        <div className="text-center py-12">
          <Navigation className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Real-time Tracking</h3>
          <p className="text-gray-600">GPS tracking feature coming soon!</p>
        </div>
      </div>
    </div>
  )

  const renderPayments = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Payment Management</h2>
        <div className="text-center py-12">
          <CreditCard className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Payment System</h3>
          <p className="text-gray-600">Online payment feature coming soon!</p>
        </div>
      </div>
    </div>
  )

  const renderReviews = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Service Reviews</h2>
        <div className="text-center py-12">
          <Star className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Review System</h3>
          <p className="text-gray-600">Rating and review feature coming soon!</p>
        </div>
      </div>
    </div>
  )

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview()
      case 'admission':
        return renderAdmission()
      case 'services':
        return renderServices()
      case 'schools':
        return renderSchools()
      case 'tracking':
        return renderTracking()
      case 'payments':
        return renderPayments()
      case 'reviews':
        return renderReviews()
      default:
        return renderOverview()
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Bus className="w-8 h-8 text-blue-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">User Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">Welcome, {student.name}</span>
              <button
                onClick={() => navigate('/account-settings')}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Settings
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab Navigation */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* Tab Content */}
        {renderTabContent()}
      </main>
    </div>
  )
}

export default UserDashboard 