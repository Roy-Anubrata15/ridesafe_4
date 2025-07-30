import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useAuth } from '../shared/contexts/AuthContext'
import { getUserDataByEmail } from '../shared/services/userDataService'
import { getAdmissionFormsByEmail } from '../features/admin/services/admissionService'

interface Student {
  id: string
  name: string
  class: string
  school: string
  pickupLocation: string
  dropLocation: string
  monthlyAmount: number
  guardianName: string
  guardianPhone: string
  alternatePhone: string
  guardianEmail: string
  admissionDate: Date
  status: 'active' | 'inactive' | 'pending'
  admissionStatus: 'none' | 'pending' | 'approved' | 'rejected'
}

interface UserDataContextType {
  student: Student | null
  loading: boolean
  updateStudent: (updates: Partial<Student>) => void
  updateEditableData: (updates: Partial<Pick<Student, 'guardianName' | 'guardianPhone' | 'alternatePhone' | 'guardianEmail'>>) => void
  updateAdmissionData: (updates: Partial<Pick<Student, 'name' | 'class' | 'school' | 'pickupLocation' | 'dropLocation' | 'monthlyAmount'>>) => void
  refreshUserData: () => Promise<void>
}

const UserDataContext = createContext<UserDataContextType | undefined>(undefined)

export const useUserData = () => {
  const context = useContext(UserDataContext)
  if (context === undefined) {
    throw new Error('useUserData must be used within a UserDataProvider')
  }
  return context
}

interface UserDataProviderProps {
  children: ReactNode
}

export const UserDataProvider: React.FC<UserDataProviderProps> = ({ children }) => {
  const { currentUser } = useAuth()
  const [student, setStudent] = useState<Student | null>(null)
  const [loading, setLoading] = useState(true)

  const loadUserData = async () => {
    if (!currentUser?.email) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      
      // Get user data from Firebase
      const userData = await getUserDataByEmail(currentUser.email)
      
      if (userData) {
        // Get admission form data
        const admissionForms = await getAdmissionFormsByEmail(currentUser.email)
        const approvedForm = admissionForms.find(form => form.status === 'approved')
        
        const studentData: Student = {
          id: userData.id || currentUser.uid,
          name: userData.studentName || approvedForm?.studentName || 'Not Set',
          class: userData.studentClass || approvedForm?.studentClass || 'Not Set',
          school: userData.schoolName || approvedForm?.schoolName || 'Not Set',
          pickupLocation: userData.pickupLocation || approvedForm?.pickupLocation || 'Not Set',
          dropLocation: userData.dropLocation || approvedForm?.dropLocation || 'Not Set',
          monthlyAmount: userData.monthlyAmount || approvedForm?.monthlyAmount || 0,
          guardianName: userData.guardianName || approvedForm?.guardianName || 'Not Set',
          guardianPhone: userData.guardianPhone || approvedForm?.guardianPhone || 'Not Set',
          alternatePhone: userData.alternatePhone || approvedForm?.alternatePhone || '',
          guardianEmail: userData.guardianEmail || approvedForm?.guardianEmail || currentUser.email,
          admissionDate: approvedForm?.submittedAt || new Date(),
          status: userData.status || 'pending',
          admissionStatus: userData.admissionStatus || 'none'
        }
        
        setStudent(studentData)
      } else {
        // Set default data if no user data found
        setStudent({
          id: currentUser.uid,
          name: 'Not Set',
          class: 'Not Set',
          school: 'Not Set',
          pickupLocation: 'Not Set',
          dropLocation: 'Not Set',
          monthlyAmount: 0,
          guardianName: 'Not Set',
          guardianPhone: 'Not Set',
          alternatePhone: '',
          guardianEmail: currentUser.email,
          admissionDate: new Date(),
          status: 'pending',
          admissionStatus: 'none'
        })
      }
    } catch (error) {
      console.error('Error loading user data:', error)
      // Set default data on error
      setStudent({
        id: currentUser.uid,
        name: 'Not Set',
        class: 'Not Set',
        school: 'Not Set',
        pickupLocation: 'Not Set',
        dropLocation: 'Not Set',
        monthlyAmount: 0,
        guardianName: 'Not Set',
        guardianPhone: 'Not Set',
        alternatePhone: '',
        guardianEmail: currentUser.email,
        admissionDate: new Date(),
        status: 'pending',
        admissionStatus: 'none'
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUserData()
  }, [currentUser])

  const updateStudent = (updates: Partial<Student>) => {
    setStudent(prev => prev ? { ...prev, ...updates } : null)
  }

  const updateEditableData = (updates: Partial<Pick<Student, 'guardianName' | 'guardianPhone' | 'alternatePhone' | 'guardianEmail'>>) => {
    setStudent(prev => prev ? { ...prev, ...updates } : null)
  }

  const updateAdmissionData = (updates: Partial<Pick<Student, 'name' | 'class' | 'school' | 'pickupLocation' | 'dropLocation' | 'monthlyAmount'>>) => {
    setStudent(prev => prev ? { ...prev, ...updates } : null)
  }

  const refreshUserData = async () => {
    await loadUserData()
  }

  const value: UserDataContextType = {
    student,
    loading,
    updateStudent,
    updateEditableData,
    updateAdmissionData,
    refreshUserData
  }

  return (
    <UserDataContext.Provider value={value}>
      {children}
    </UserDataContext.Provider>
  )
} 