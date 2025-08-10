import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  updateDoc, 
  query, 
  where, 
  onSnapshot,
  orderBy,
  serverTimestamp,

} from 'firebase/firestore'
import { db } from '../firebase/config'
import { School, BusRoute, Bus, Attendance, Location, Student } from '../types'

// Map Service for handling all map-related operations
export class MapService {
  
  // Schools Management
  static async getSchools(): Promise<School[]> {
    try {
      const schoolsRef = collection(db, 'schools')
      const q = query(schoolsRef, where('isActive', '==', true), orderBy('name'))
      const snapshot = await getDocs(q)
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      })) as School[]
    } catch (error) {
      console.error('Error fetching schools:', error)
      throw error
    }
  }

  static async getSchoolById(schoolId: string): Promise<School | null> {
    try {
      const schoolRef = doc(db, 'schools', schoolId)
      const schoolDoc = await getDoc(schoolRef)
      
      if (schoolDoc.exists()) {
        return {
          id: schoolDoc.id,
          ...schoolDoc.data(),
          createdAt: schoolDoc.data().createdAt?.toDate() || new Date(),
          updatedAt: schoolDoc.data().updatedAt?.toDate() || new Date()
        } as School
      }
      return null
    } catch (error) {
      console.error('Error fetching school:', error)
      throw error
    }
  }

  static async createSchool(schoolData: Omit<School, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const schoolsRef = collection(db, 'schools')
      const newSchoolRef = doc(schoolsRef)
      
      await setDoc(newSchoolRef, {
        ...schoolData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      
      return newSchoolRef.id
    } catch (error) {
      console.error('Error creating school:', error)
      throw error
    }
  }

  static async updateSchool(schoolId: string, updates: Partial<School>): Promise<void> {
    try {
      const schoolRef = doc(db, 'schools', schoolId)
      await updateDoc(schoolRef, {
        ...updates,
        updatedAt: serverTimestamp()
      })
    } catch (error) {
      console.error('Error updating school:', error)
      throw error
    }
  }

  // Bus Routes Management
  static async getRoutes(): Promise<BusRoute[]> {
    try {
      const routesRef = collection(db, 'busRoutes')
      const q = query(routesRef, where('isActive', '==', true), orderBy('name'))
      const snapshot = await getDocs(q)
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      })) as BusRoute[]
    } catch (error) {
      console.error('Error fetching routes:', error)
      throw error
    }
  }

  static async getRoutesBySchool(schoolId: string): Promise<BusRoute[]> {
    try {
      const routesRef = collection(db, 'busRoutes')
      const q = query(
        routesRef, 
        where('schoolId', '==', schoolId),
        where('isActive', '==', true),
        orderBy('name')
      )
      const snapshot = await getDocs(q)
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      })) as BusRoute[]
    } catch (error) {
      console.error('Error fetching routes by school:', error)
      throw error
    }
  }

  static async getRoutesByDriver(driverId: string): Promise<BusRoute[]> {
    try {
      const routesRef = collection(db, 'busRoutes')
      const q = query(
        routesRef, 
        where('driverId', '==', driverId),
        where('isActive', '==', true),
        orderBy('name')
      )
      const snapshot = await getDocs(q)
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      })) as BusRoute[]
    } catch (error) {
      console.error('Error fetching routes by driver:', error)
      throw error
    }
  }

  static async createRoute(routeData: Omit<BusRoute, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const routesRef = collection(db, 'busRoutes')
      const newRouteRef = doc(routesRef)
      
      await setDoc(newRouteRef, {
        ...routeData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      
      return newRouteRef.id
    } catch (error) {
      console.error('Error creating route:', error)
      throw error
    }
  }

  static async updateRoute(routeId: string, updates: Partial<BusRoute>): Promise<void> {
    try {
      const routeRef = doc(db, 'busRoutes', routeId)
      await updateDoc(routeRef, {
        ...updates,
        updatedAt: serverTimestamp()
      })
    } catch (error) {
      console.error('Error updating route:', error)
      throw error
    }
  }

  // Bus Management
  static async getBuses(): Promise<Bus[]> {
    try {
      const busesRef = collection(db, 'buses')
      const q = query(busesRef, where('status', '==', 'active'), orderBy('vehicleNumber'))
      const snapshot = await getDocs(q)
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        lastUpdated: doc.data().lastUpdated?.toDate() || new Date(),
        createdAt: doc.data().createdAt?.toDate() || new Date()
      })) as Bus[]
    } catch (error) {
      console.error('Error fetching buses:', error)
      throw error
    }
  }

  static async getBusByDriver(driverId: string): Promise<Bus | null> {
    try {
      const busesRef = collection(db, 'buses')
      const q = query(busesRef, where('driverId', '==', driverId), where('status', '==', 'active'))
      const snapshot = await getDocs(q)
      
      if (snapshot.docs.length > 0) {
        const busDoc = snapshot.docs[0]
        return {
          id: busDoc.id,
          ...busDoc.data(),
          lastUpdated: busDoc.data().lastUpdated?.toDate() || new Date(),
          createdAt: busDoc.data().createdAt?.toDate() || new Date()
        } as Bus
      }
      return null
    } catch (error) {
      console.error('Error fetching bus by driver:', error)
      throw error
    }
  }

  static async updateBusLocation(busId: string, location: Location): Promise<void> {
    try {
      const busRef = doc(db, 'buses', busId)
      await updateDoc(busRef, {
        currentLocation: location,
        lastUpdated: serverTimestamp()
      })
    } catch (error) {
      console.error('Error updating bus location:', error)
      throw error
    }
  }

  // Attendance Management
  static async getAttendanceByDate(date: string): Promise<Attendance[]> {
    try {
      const attendanceRef = collection(db, 'attendance')
      const q = query(attendanceRef, where('date', '==', date))
      const snapshot = await getDocs(q)
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      })) as Attendance[]
    } catch (error) {
      console.error('Error fetching attendance:', error)
      throw error
    }
  }

  static async getAttendanceByStudent(studentId: string, date: string): Promise<Attendance | null> {
    try {
      const attendanceRef = collection(db, 'attendance')
      const q = query(
        attendanceRef, 
        where('studentId', '==', studentId),
        where('date', '==', date)
      )
      const snapshot = await getDocs(q)
      
      if (snapshot.docs.length > 0) {
        const attendanceDoc = snapshot.docs[0]
        return {
          id: attendanceDoc.id,
          ...attendanceDoc.data(),
          updatedAt: attendanceDoc.data().updatedAt?.toDate() || new Date()
        } as Attendance
      }
      return null
    } catch (error) {
      console.error('Error fetching student attendance:', error)
      throw error
    }
  }

  static async updateAttendance(attendanceData: Omit<Attendance, 'id' | 'updatedAt'>): Promise<void> {
    try {
      const attendanceRef = collection(db, 'attendance')
      const q = query(
        attendanceRef, 
        where('studentId', '==', attendanceData.studentId),
        where('date', '==', attendanceData.date)
      )
      const snapshot = await getDocs(q)
      
      if (snapshot.docs.length > 0) {
        // Update existing attendance
        const attendanceDoc = snapshot.docs[0]
        await updateDoc(attendanceDoc.ref, {
          status: attendanceData.status,
          updatedAt: serverTimestamp()
        })
      } else {
        // Create new attendance record
        const newAttendanceRef = doc(attendanceRef)
        await setDoc(newAttendanceRef, {
          ...attendanceData,
          updatedAt: serverTimestamp()
        })
      }
    } catch (error) {
      console.error('Error updating attendance:', error)
      throw error
    }
  }

  // Students Management
  static async getStudentsBySchool(schoolId: string): Promise<Student[]> {
    try {
      const studentsRef = collection(db, 'students')
      const q = query(studentsRef, where('schoolId', '==', schoolId), orderBy('firstName'))
      const snapshot = await getDocs(q)
      
      return snapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          name: data.name || '',
          class: data.class || '',
          school: data.school || '',
          parentId: data.parentId || '',
          pickupAddress: data.pickupAddress || '',
          pickupLocation: data.pickupLocation,
          dropLocation: data.dropLocation,
          status: data.status || 'pending',
          createdAt: data.createdAt?.toDate() || new Date()
        } as Student
      })
    } catch (error) {
      console.error('Error fetching students by school:', error)
      throw error
    }
  }

  // Real-time Listeners
  static subscribeToBusLocation(busId: string, callback: (bus: Bus) => void) {
    const busRef = doc(db, 'buses', busId)
    return onSnapshot(busRef, (doc) => {
      if (doc.exists()) {
        const bus = {
          id: doc.id,
          ...doc.data(),
          lastUpdated: doc.data().lastUpdated?.toDate() || new Date(),
          createdAt: doc.data().createdAt?.toDate() || new Date()
        } as Bus
        callback(bus)
      }
    })
  }

  static subscribeToRouteUpdates(routeId: string, callback: (route: BusRoute) => void) {
    const routeRef = doc(db, 'busRoutes', routeId)
    return onSnapshot(routeRef, (doc) => {
      if (doc.exists()) {
        const route = {
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          updatedAt: doc.data().updatedAt?.toDate() || new Date()
        } as BusRoute
        callback(route)
      }
    })
  }

  // Route Optimization (Simple algorithm)
  static optimizeRoute(stops: Location[]): Location[] {
    if (stops.length <= 2) return stops
    
    // Simple nearest neighbor algorithm
    const optimized: Location[] = []
    const unvisited = [...stops]
    
    // Start with the first stop
    optimized.push(unvisited.shift()!)
    
    while (unvisited.length > 0) {
      const current = optimized[optimized.length - 1]
      let nearestIndex = 0
      let nearestDistance = this.calculateDistance(current, unvisited[0])
      
      // Find nearest unvisited stop
      for (let i = 1; i < unvisited.length; i++) {
        const distance = this.calculateDistance(current, unvisited[i])
        if (distance < nearestDistance) {
          nearestDistance = distance
          nearestIndex = i
        }
      }
      
      optimized.push(unvisited.splice(nearestIndex, 1)[0])
    }
    
    return optimized
  }

  // Utility functions
  static calculateDistance(point1: Location, point2: Location): number {
    const R = 6371 // Earth's radius in kilometers
    const dLat = this.toRadians(point2.lat - point1.lat)
    const dLng = this.toRadians(point2.lng - point1.lng)
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(point1.lat)) * Math.cos(this.toRadians(point2.lat)) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2)
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  private static toRadians(degrees: number): number {
    return degrees * (Math.PI / 180)
  }

  // Geocoding helper (you can integrate with a geocoding service later)
  static async geocodeAddress(address: string): Promise<Location | null> {
    // For now, return null - you can integrate with Google Maps Geocoding API or similar
    // This is a placeholder for future implementation
    console.log('Geocoding address:', address)
    return null
  }
} 