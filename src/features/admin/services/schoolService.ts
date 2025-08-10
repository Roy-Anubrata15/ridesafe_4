import { 
  collection, 
  query, 
  where, 
  getDocs, 
  doc, 
  addDoc,
  updateDoc,

  orderBy,
  onSnapshot,
  writeBatch,
  serverTimestamp
} from 'firebase/firestore'
import { db } from '../../../shared/services/firebase/config'
import { School, AdminNotification, NotificationThresholds } from '../types/admin'

// Default notification thresholds
const DEFAULT_THRESHOLDS: NotificationThresholds[] = [
  { studentCount: 10, enabled: true },
  { studentCount: 25, enabled: true },
  { studentCount: 50, enabled: true },
  { studentCount: 100, enabled: true }
]

// Create a new school
export const createSchool = async (schoolData: Omit<School, 'id' | 'createdAt' | 'updatedAt' | 'totalStudents'>): Promise<string> => {
  try {
    const schoolsRef = collection(db, 'schools')
    const newSchool = {
      ...schoolData,
      totalStudents: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }
    
    const docRef = await addDoc(schoolsRef, newSchool)
    return docRef.id
  } catch (error) {
    console.error('Error creating school:', error)
    throw error
  }
}

// Get all schools
export const getAllSchools = async (): Promise<School[]> => {
  try {
    const schoolsRef = collection(db, 'schools')
    const q = query(schoolsRef, orderBy('createdAt', 'desc'))
    const querySnapshot = await getDocs(q)
    
    const schools: School[] = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    })) as School[]
    
    return schools
  } catch (error) {
    console.error('Error fetching schools:', error)
    throw error
  }
}

// Get enabled schools only (for user admission forms)
export const getEnabledSchools = async (): Promise<School[]> => {
  try {
    const schoolsRef = collection(db, 'schools')
    const q = query(
      schoolsRef, 
      where('isActive', '==', true),
      orderBy('name', 'asc')
    )
    const querySnapshot = await getDocs(q)
    
    const schools: School[] = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    })) as School[]
    
    return schools
  } catch (error) {
    console.error('Error fetching enabled schools:', error)
    throw error
  }
}

// Get school by ID
export const getSchoolById = async (schoolId: string): Promise<School | null> => {
  try {
    const schoolDoc = await getDocs(query(collection(db, 'schools'), where('__name__', '==', schoolId)))
    
    if (schoolDoc.empty) {
      return null
    }
    
    const data = schoolDoc.docs[0].data()
    return {
      id: schoolDoc.docs[0].id,
      ...data,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date()
    } as School
  } catch (error) {
    console.error('Error fetching school by ID:', error)
    throw error
  }
}

// Update school
export const updateSchool = async (schoolId: string, updates: Partial<School>): Promise<boolean> => {
  try {
    const schoolRef = doc(db, 'schools', schoolId)
    await updateDoc(schoolRef, {
      ...updates,
      updatedAt: serverTimestamp()
    })
    return true
  } catch (error) {
    console.error('Error updating school:', error)
    throw error
  }
}

// Delete school
export const deleteSchool = async (schoolId: string): Promise<boolean> => {
  try {
    const batch = writeBatch(db)
    
    // Delete the school
    const schoolRef = doc(db, 'schools', schoolId)
    batch.delete(schoolRef)
    
    // Update all admission forms that reference this school
    const admissionFormsRef = collection(db, 'admissionForms')
    const admissionQuery = query(admissionFormsRef, where('schoolId', '==', schoolId))
    const admissionDocs = await getDocs(admissionQuery)
    
    admissionDocs.docs.forEach(doc => {
      batch.update(doc.ref, {
        schoolId: '',
        schoolName: 'School Deleted',
        updatedAt: serverTimestamp()
      })
    })
    
    await batch.commit()
    return true
  } catch (error) {
    console.error('Error deleting school:', error)
    throw error
  }
}

// Enable/Disable school
export const toggleSchoolStatus = async (schoolId: string, isActive: boolean): Promise<boolean> => {
  try {
    const schoolRef = doc(db, 'schools', schoolId)
    await updateDoc(schoolRef, {
      isActive,
      updatedAt: serverTimestamp()
    })
    
    // Create notification for status change
    await createNotification({
      type: 'school_status_change',
      title: `School ${isActive ? 'Enabled' : 'Disabled'}`,
      message: `School has been ${isActive ? 'enabled' : 'disabled'}`,
      schoolId,
      isRead: false,
      createdBy: 'system'
    })
    
    return true
  } catch (error) {
    console.error('Error toggling school status:', error)
    throw error
  }
}

// Update school student count
export const updateSchoolStudentCount = async (schoolId: string, count: number): Promise<boolean> => {
  try {
    const schoolRef = doc(db, 'schools', schoolId)
    await updateDoc(schoolRef, {
      totalStudents: count,
      updatedAt: serverTimestamp()
    })
    
    // Check thresholds and create notifications
    await checkStudentCountThresholds(schoolId, count)
    
    return true
  } catch (error) {
    console.error('Error updating school student count:', error)
    throw error
  }
}

// Calculate and update real student count for a specific school
export const calculateAndUpdateSchoolStudentCount = async (schoolId: string): Promise<number> => {
  try {
    // Import the function to get students by school
    const { getStudentsBySchool } = await import('./schoolStudentsService')
    
    // Get all approved students for this school
    const students = await getStudentsBySchool(schoolId)
    const realCount = students.length
    
    // Update the school's totalStudents field
    await updateSchoolStudentCount(schoolId, realCount)
    
    return realCount
  } catch (error) {
    console.error('Error calculating school student count:', error)
    throw error
  }
}

// Calculate and update student counts for all schools
export const calculateAndUpdateAllSchoolStudentCounts = async (): Promise<Record<string, number>> => {
  try {
    // Get all schools
    const schools = await getAllSchools()
    const { getStudentsBySchool } = await import('./schoolStudentsService')
    
    const results: Record<string, number> = {}
    
    // Calculate count for each school
    for (const school of schools) {
      const students = await getStudentsBySchool(school.id)
      const realCount = students.length
      
      // Update the school's totalStudents field
      await updateSchoolStudentCount(school.id, realCount)
      results[school.id] = realCount
    }
    
    return results
  } catch (error) {
    console.error('Error calculating all school student counts:', error)
    throw error
  }
}

// Get real-time student count for a school (without updating the database)
export const getRealTimeStudentCount = async (schoolId: string): Promise<number> => {
  try {
    const { getStudentsBySchool } = await import('./schoolStudentsService')
    const students = await getStudentsBySchool(schoolId)
    return students.length
  } catch (error) {
    console.error('Error getting real-time student count:', error)
    throw error
  }
}

// Real-time subscription to schools
export const subscribeToSchools = (callback: (schools: School[]) => void) => {
  const schoolsRef = collection(db, 'schools')
  const q = query(schoolsRef, orderBy('createdAt', 'desc'))
  
  return onSnapshot(q, (querySnapshot) => {
    const schools: School[] = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    })) as School[]
    
    callback(schools)
  })
}

// Real-time subscription to enabled schools
export const subscribeToEnabledSchools = (callback: (schools: School[]) => void) => {
  const schoolsRef = collection(db, 'schools')
  const q = query(
    schoolsRef, 
    where('isActive', '==', true),
    orderBy('name', 'asc')
  )
  
  return onSnapshot(q, (querySnapshot) => {
    const schools: School[] = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    })) as School[]
    
    callback(schools)
  })
}

// Notification functions
export const createNotification = async (notificationData: Omit<AdminNotification, 'id' | 'createdAt'>): Promise<string> => {
  try {
    const notificationsRef = collection(db, 'adminNotifications')
    const newNotification = {
      ...notificationData,
      createdAt: serverTimestamp()
    }
    
    const docRef = await addDoc(notificationsRef, newNotification)
    return docRef.id
  } catch (error) {
    console.error('Error creating notification:', error)
    throw error
  }
}

export const getNotifications = async (): Promise<AdminNotification[]> => {
  try {
    const notificationsRef = collection(db, 'adminNotifications')
    const q = query(notificationsRef, orderBy('createdAt', 'desc'))
    const querySnapshot = await getDocs(q)
    
    const notifications: AdminNotification[] = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date()
    })) as AdminNotification[]
    
    return notifications
  } catch (error) {
    console.error('Error fetching notifications:', error)
    throw error
  }
}

export const markNotificationAsRead = async (notificationId: string): Promise<boolean> => {
  try {
    const notificationRef = doc(db, 'adminNotifications', notificationId)
    await updateDoc(notificationRef, {
      isRead: true,
      updatedAt: serverTimestamp()
    })
    return true
  } catch (error) {
    console.error('Error marking notification as read:', error)
    throw error
  }
}

// Check student count thresholds
const checkStudentCountThresholds = async (schoolId: string, studentCount: number): Promise<void> => {
  try {
    const school = await getSchoolById(schoolId)
    if (!school) return
    
    for (const threshold of DEFAULT_THRESHOLDS) {
      if (threshold.enabled && studentCount >= threshold.studentCount) {
        // Check if notification already exists for this threshold
        const notificationsRef = collection(db, 'adminNotifications')
        const existingQuery = query(
          notificationsRef,
          where('type', '==', 'student_threshold'),
          where('schoolId', '==', schoolId),
          where('threshold', '==', threshold.studentCount)
        )
        const existingDocs = await getDocs(existingQuery)
        
        if (existingDocs.empty) {
          await createNotification({
            type: 'student_threshold',
            title: `Student Count Threshold Reached`,
            message: `${school.name} has reached ${studentCount} students (threshold: ${threshold.studentCount})`,
            schoolId,
            schoolName: school.name,
            studentCount,
            threshold: threshold.studentCount,
            isRead: false,
            createdBy: 'system'
          })
        }
      }
    }
  } catch (error) {
    console.error('Error checking student count thresholds:', error)
  }
}

// Real-time subscription to notifications
export const subscribeToNotifications = (callback: (notifications: AdminNotification[]) => void) => {
  const notificationsRef = collection(db, 'adminNotifications')
  const q = query(notificationsRef, orderBy('createdAt', 'desc'))
  
  return onSnapshot(q, (querySnapshot) => {
    const notifications: AdminNotification[] = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date()
    })) as AdminNotification[]
    
    callback(notifications)
  })
}
 