import React, { useState } from 'react'
import { Bus, User, Shield, Eye, EyeOff, Car } from 'lucide-react'
import { useAuth } from '../shared/contexts/AuthContext'
import { createUserDocument, checkEmailExistsForRole, cleanupUnverifiedUsers } from '../shared/services/authService'
import { validateAdminCode, markAdminCodeAsUsed } from '../services/adminService'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'


type RegisterType = 'user' | 'admin' | 'driver'

interface FormData {
  // Common fields
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  name: string;
  
  // User specific (simplified)
  studentName: string;
  
  // Driver specific
  licenseNumber: string;
  vehicleNumber: string;
  experience: string;
  
  // Admin specific
  adminCode: string;
}

const RegisterPage = () => {
  const [activeTab, setActiveTab] = useState<RegisterType>('user')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    name: '',
    studentName: '',
    licenseNumber: '',
    vehicleNumber: '',
    experience: '',
    adminCode: ''
  })

  const { register, sendVerificationEmail } = useAuth()
  const navigate = useNavigate()

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const validateForm = (): string | null => {
    // Check if passwords match
    if (formData.password !== formData.confirmPassword) {
      return 'Passwords do not match'
    }

    // Check password strength
    if (formData.password.length < 6) {
      return 'Password must be at least 6 characters long'
    }

    // Check required fields based on user type
    if (!formData.name || !formData.email || !formData.phone) {
      return 'Please fill in all required fields'
    }

    if (activeTab === 'user' && !formData.studentName) {
      return 'Please enter student name'
    }

    if (activeTab === 'admin' && !formData.adminCode) {
      return 'Please enter admin code'
    }

    if (activeTab === 'driver' && (!formData.licenseNumber || !formData.vehicleNumber || !formData.experience)) {
      return 'Please fill in all driver details'
    }

    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Validate form
      const validationError = validateForm()
      if (validationError) {
        toast.error(validationError)
        return
      }

      // Check if email already exists for this role
      const emailExists = await checkEmailExistsForRole(formData.email, activeTab)
      if (emailExists) {
        toast.error('An account with this email already exists for this role')
        return
      }

      // For admin registration, validate admin code
      if (activeTab === 'admin') {
        const isValidCode = await validateAdminCode(formData.adminCode)
        if (!isValidCode) {
          toast.error('Invalid admin code')
          return
        }
      }

      // Clean up any unverified users with the same email
      await cleanupUnverifiedUsers(formData.email)

      // Create user account
      const userCredential = await register(formData.email, formData.password)

      // Prepare user data based on role
      const userData = {
        uid: userCredential.user.uid,
        email: formData.email,
        role: activeTab as 'user' | 'admin' | 'driver',
        name: formData.name,
        phone: formData.phone,
        createdAt: new Date(),
        emailVerified: false,
        ...(activeTab === 'user' && { studentName: formData.studentName }),
        ...(activeTab === 'driver' && {
          licenseNumber: formData.licenseNumber,
          vehicleNumber: formData.vehicleNumber,
          experience: formData.experience
        }),
        ...(activeTab === 'admin' && { adminCode: formData.adminCode })
      }

      // Create user document in Firestore
      await createUserDocument(userCredential.user, userData)

      // Mark admin code as used if it's an admin registration
      if (activeTab === 'admin') {
        await markAdminCodeAsUsed(formData.adminCode, userCredential.user.uid)
      }

      // Send verification email
      await sendVerificationEmail()

      toast.success('Account created successfully! Please check your email to verify your account.')
      navigate('/verify-email')

    } catch (error: any) {
      console.error('Registration error:', error)
      let errorMessage = 'Registration failed. Please try again.'
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'An account with this email already exists.'
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak. Please choose a stronger password.'
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Please enter a valid email address.'
      }
      
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const renderUserForm = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Student Name *</label>
        <input
          type="text"
          value={formData.studentName}
          onChange={(e) => handleInputChange('studentName', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Enter student's full name"
        />
      </div>
    </div>
  )

  const renderAdminForm = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Admin Code *</label>
        <input
          type="text"
          value={formData.adminCode}
          onChange={(e) => handleInputChange('adminCode', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Enter admin access code"
        />
        <p className="text-xs text-gray-500 mt-1">You need a valid admin code to register as an administrator.</p>
      </div>
    </div>
  )

  const renderDriverForm = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">License Number *</label>
        <input
          type="text"
          value={formData.licenseNumber}
          onChange={(e) => handleInputChange('licenseNumber', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Enter driving license number"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Number *</label>
        <input
          type="text"
          value={formData.vehicleNumber}
          onChange={(e) => handleInputChange('vehicleNumber', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Enter vehicle registration number"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Years of Experience *</label>
        <input
          type="text"
          value={formData.experience}
          onChange={(e) => handleInputChange('experience', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Enter years of driving experience"
        />
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <Bus className="w-12 h-12 text-blue-600" />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          Create your account
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Choose your role and get started
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {/* Tab Navigation */}
          <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-6">
            <button
              onClick={() => setActiveTab('user')}
              className={`flex-1 flex items-center justify-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === 'user'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <User className="w-4 h-4 mr-2" />
              User
            </button>
            <button
              onClick={() => setActiveTab('admin')}
              className={`flex-1 flex items-center justify-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === 'admin'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Shield className="w-4 h-4 mr-2" />
              Admin
            </button>
            <button
              onClick={() => setActiveTab('driver')}
              className={`flex-1 flex items-center justify-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === 'driver'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Car className="w-4 h-4 mr-2" />
              Driver
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Common Fields */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter your email address"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number *</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter your phone number"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Create a password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPassword ? <EyeOff className="w-4 h-4 text-gray-400" /> : <Eye className="w-4 h-4 text-gray-400" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password *</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                  className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Confirm your password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4 text-gray-400" /> : <Eye className="w-4 h-4 text-gray-400" />}
                </button>
              </div>
            </div>

            {/* Role-specific fields */}
            {activeTab === 'user' && renderUserForm()}
            {activeTab === 'admin' && renderAdminForm()}
            {activeTab === 'driver' && renderDriverForm()}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Already have an account?</span>
              </div>
            </div>

            <div className="mt-6">
              <button
                onClick={() => navigate('/login')}
                className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Sign in instead
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage 