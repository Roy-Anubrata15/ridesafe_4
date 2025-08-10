import { 
  collection, 
  query, 
  where, 
  getDocs, 
  doc, 
 
  orderBy,
  onSnapshot,
  writeBatch,
  serverTimestamp
} from 'firebase/firestore'
import { db } from '../../../shared/services/firebase/config'
import { SchoolStudent, School } from '../types/admin'
import { AdmissionForm } from '../types/admin'

// Fetch all approved students grouped by school
export const getSchoolStudents = async (): Promise<SchoolStudent[]> => {
  try {
    // Get all approved admission forms using optimized query with indexes
    const admissionFormsRef = collection(db, 'admissionForms')
    const q = query(
      admissionFormsRef,
      where('status', '==', 'approved'),
      orderBy('submittedAt', 'desc')
    )
    const querySnapshot = await getDocs(q)
    
    // Convert admission forms to school students
    const students: SchoolStudent[] = querySnapshot.docs.map(doc => {
      const data = doc.data()
      return {
        id: doc.id,
        userId: data.userId || '',
        userEmail: data.userEmail,
        schoolId: data.schoolId,
        schoolName: data.schoolName,
        studentName: data.studentName,
        studentClass: data.studentClass,
        guardianName: data.guardianName,
        guardianPhone: data.guardianPhone,
        alternatePhone: data.alternatePhone || '',
        pickupLocation: data.pickupLocation,
        dropLocation: data.dropLocation,
        monthlyAmount: data.monthlyAmount || 0,
        admissionStatus: 'approved',
        admissionDate: data.submittedAt?.toDate() || new Date(),
        isActive: true,
        createdAt: data.submittedAt?.toDate() || new Date(),
        updatedAt: data.reviewedAt?.toDate() || new Date()
      }
    })
    
    return students
  } catch (error) {
    console.error('Error fetching school students:', error)
    throw error
  }
}

// Fetch students for a specific school
export const getStudentsBySchool = async (schoolId: string): Promise<SchoolStudent[]> => {
  try {
    // Validate schoolId
    if (!schoolId) {
      console.warn('getStudentsBySchool called with undefined schoolId')
      return []
    }
    
    const admissionFormsRef = collection(db, 'admissionForms')
    const q = query(
      admissionFormsRef,
      where('schoolId', '==', schoolId),
      where('status', '==', 'approved'),
      orderBy('submittedAt', 'desc')
    )
    const querySnapshot = await getDocs(q)
    
    const students: SchoolStudent[] = querySnapshot.docs.map(doc => {
      const data = doc.data()
      return {
        id: doc.id,
        userId: data.userId || '',
        userEmail: data.userEmail,
        schoolId: data.schoolId,
        schoolName: data.schoolName,
        studentName: data.studentName,
        studentClass: data.studentClass,
        guardianName: data.guardianName,
        guardianPhone: data.guardianPhone,
        alternatePhone: data.alternatePhone || '',
        pickupLocation: data.pickupLocation,
        dropLocation: data.dropLocation,
        monthlyAmount: data.monthlyAmount || 0,
        admissionStatus: 'approved',
        admissionDate: data.submittedAt?.toDate() || new Date(),
        isActive: true,
        createdAt: data.submittedAt?.toDate() || new Date(),
        updatedAt: data.reviewedAt?.toDate() || new Date()
      }
    })
    
    return students
  } catch (error) {
    console.error('Error fetching students by school:', error)
    throw error
  }
}

// Update student details (updates both admission form and user data)
// Helper function to update school student count when admission status changes
const updateSchoolStudentCountOnStatusChange = async (schoolId: string): Promise<void> => {
  try {
    const { calculateAndUpdateSchoolStudentCount } = await import('./schoolService')
    await calculateAndUpdateSchoolStudentCount(schoolId)
  } catch (error) {
    console.error('Error updating school student count on status change:', error)
  }
}

export const updateStudentDetails = async (
  studentId: string, 
  updates: Partial<SchoolStudent>
): Promise<boolean> => {
  try {
    const batch = writeBatch(db)
    
    // Get the current form data to check if schoolId is changing
    const formDoc = await getDocs(query(collection(db, 'admissionForms'), where('__name__', '==', studentId)))
    if (formDoc.empty) {
      throw new Error('Admission form not found')
    }
    
    const currentFormData = formDoc.docs[0].data()
    const currentSchoolId = currentFormData.schoolId
    const newSchoolId = updates.schoolId
    
    // Update admission form
    const formRef = doc(db, 'admissionForms', studentId)
    batch.update(formRef, {
      ...updates,
      updatedAt: serverTimestamp()
    })
    
    // Update user's data
    const userQuery = query(collection(db, 'users'), where('email', '==', currentFormData.userEmail))
    const userDocs = await getDocs(userQuery)
    
    if (!userDocs.empty) {
      const userRef = userDocs.docs[0].ref
      batch.update(userRef, {
        ...updates,
        updatedAt: serverTimestamp()
      })
    }
    
    await batch.commit()
    
    // Update school student counts if school changed or status changed
    if (newSchoolId && newSchoolId !== currentSchoolId) {
      // Update count for old school
      if (currentSchoolId) {
        await updateSchoolStudentCountOnStatusChange(currentSchoolId)
      }
      // Update count for new school
      await updateSchoolStudentCountOnStatusChange(newSchoolId)
    } else if (currentSchoolId) {
      // Update count for current school if other details changed
      await updateSchoolStudentCountOnStatusChange(currentSchoolId)
    }
    
    return true
  } catch (error) {
    console.error('Error updating student details:', error)
    throw error
  }
}

// Get admission form details for a student
export const getStudentAdmissionForm = async (studentId: string): Promise<AdmissionForm | null> => {
  try {
    const formDoc = await getDocs(query(collection(db, 'admissionForms'), where('__name__', '==', studentId)))
    if (formDoc.empty) {
      return null
    }
    
    const data = formDoc.docs[0].data()
    return {
      id: formDoc.docs[0].id,
      ...data,
      submittedAt: data.submittedAt?.toDate() || new Date(),
      reviewedAt: data.reviewedAt?.toDate()
    } as AdmissionForm
  } catch (error) {
    console.error('Error fetching student admission form:', error)
    throw error
  }
}

// Real-time subscription to school students
export const subscribeToSchoolStudents = (
  schoolId: string,
  callback: (students: SchoolStudent[]) => void
) => {
  // Validate schoolId
  if (!schoolId) {
    console.warn('subscribeToSchoolStudents called with undefined schoolId')
    return () => {} // Return empty unsubscribe function
  }
  
  const admissionFormsRef = collection(db, 'admissionForms')
  
  // Use optimized query with indexes for real-time updates
  const q = query(
    admissionFormsRef,
    where('schoolId', '==', schoolId),
    where('status', '==', 'approved'),
    orderBy('submittedAt', 'desc')
  )
  
  return onSnapshot(q, (querySnapshot) => {
    const students: SchoolStudent[] = querySnapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          userId: data.userId || '',
          userEmail: data.userEmail,
          schoolId: data.schoolId,
          schoolName: data.schoolName,
          studentName: data.studentName,
          studentClass: data.studentClass,
          guardianName: data.guardianName,
          guardianPhone: data.guardianPhone,
          alternatePhone: data.alternatePhone || '',
          pickupLocation: data.pickupLocation,
          dropLocation: data.dropLocation,
          monthlyAmount: data.monthlyAmount || 0,
          admissionStatus: 'approved',
          admissionDate: data.submittedAt?.toDate() || new Date(),
          isActive: true,
          createdAt: data.submittedAt?.toDate() || new Date(),
          updatedAt: data.reviewedAt?.toDate() || new Date()
        }
      })
    callback(students)
  })
}

// Get unique schools from approved students
export const getSchoolsFromStudents = async (): Promise<School[]> => {
  try {
    // Get students using the simplified function
    const students = await getSchoolStudents()
    
    const schoolMap = new Map<string, School>()
    
    students.forEach(student => {
      if (!schoolMap.has(student.schoolId)) {
        schoolMap.set(student.schoolId, {
          id: student.schoolId,
          name: student.schoolName,
          address: '',
                    phoneNumber: '',
          email: '',
          alternateEmail: '',
          serviceEstablished: '',
          photos: [],
          totalStudents: 0,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: ''
        })
      }
    })
    
    return Array.from(schoolMap.values())
  } catch (error) {
    console.error('Error getting schools from students:', error)
    throw error
  }
} 