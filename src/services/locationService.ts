import { doc, setDoc, getDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore'
import { db } from '../firebase/config'
import { Location } from '../types'

export interface SavedLocation {
  id: string
  userId: string
  name: string
  address: string
  coordinates: Location
  type: 'home' | 'work' | 'school' | 'other'
  isDefault: boolean
  createdAt: Date
  updatedAt: Date
}

// Helper function to convert Firebase timestamps to Date objects
const convertTimestamps = (data: any): SavedLocation => ({
  ...data,
  createdAt: data.createdAt instanceof Date ? data.createdAt : data.createdAt.toDate(),
  updatedAt: data.updatedAt instanceof Date ? data.updatedAt : data.updatedAt.toDate()
})

export class LocationService {
  
  // Save location to Firebase
  static async saveLocation(
    userId: string,
    name: string,
    address: string,
    coordinates: Location,
    type: 'home' | 'work' | 'school' | 'other' = 'other',
    isDefault: boolean = false
  ): Promise<string> {
    try {
      const locationId = `location_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      const now = new Date()
      
      const locationData: SavedLocation = {
        id: locationId,
        userId,
        name,
        address,
        coordinates,
        type,
        isDefault,
        createdAt: now,
        updatedAt: now
      }
      
      // If this is set as default, unset other default locations
      if (isDefault) {
        await this.unsetOtherDefaults(userId, type)
      }
      
      // Save to Firestore
      await setDoc(doc(db, 'locations', locationId), locationData)
      
      console.log('✅ Location saved successfully:', locationId)
      return locationId
    } catch (error) {
      console.error('❌ Error saving location:', error)
      throw new Error('Failed to save location to database')
    }
  }
  
  // Get user's saved locations
  static async getUserLocations(userId: string): Promise<SavedLocation[]> {
    try {
      const locationsRef = collection(db, 'locations')
      const q = query(locationsRef, where('userId', '==', userId))
      const querySnapshot = await getDocs(q)
      
      const locations: SavedLocation[] = []
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        locations.push(convertTimestamps(data))
      })
      
      // Sort by default first, then by creation date
      locations.sort((a, b) => {
        if (a.isDefault && !b.isDefault) return -1
        if (!a.isDefault && b.isDefault) return 1
        return b.createdAt.getTime() - a.createdAt.getTime()
      })
      
      return locations
    } catch (error) {
      console.error('❌ Error fetching user locations:', error)
      throw new Error('Failed to fetch saved locations')
    }
  }
  
  // Get a specific location by ID
  static async getLocation(locationId: string): Promise<SavedLocation | null> {
    try {
      const locationDoc = await getDoc(doc(db, 'locations', locationId))
      
      if (locationDoc.exists()) {
        const data = locationDoc.data()
        return convertTimestamps(data)
      }
      
      return null
    } catch (error) {
      console.error('❌ Error fetching location:', error)
      throw new Error('Failed to fetch location')
    }
  }
  
  // Update an existing location
  static async updateLocation(
    locationId: string,
    updates: Partial<Pick<SavedLocation, 'name' | 'address' | 'coordinates' | 'type' | 'isDefault'>>
  ): Promise<void> {
    try {
      const updateData = {
        ...updates,
        updatedAt: new Date()
      }
      
      // If this is set as default, unset other default locations
      if (updates.isDefault) {
        const location = await this.getLocation(locationId)
        if (location) {
          await this.unsetOtherDefaults(location.userId, location.type)
        }
      }
      
      await updateDoc(doc(db, 'locations', locationId), updateData)
      console.log('✅ Location updated successfully:', locationId)
    } catch (error) {
      console.error('❌ Error updating location:', error)
      throw new Error('Failed to update location')
    }
  }
  
  // Delete a location
  static async deleteLocation(locationId: string): Promise<void> {
    try {
      await setDoc(doc(db, 'locations', locationId), {}, { merge: false })
      console.log('✅ Location deleted successfully:', locationId)
    } catch (error) {
      console.error('❌ Error deleting location:', error)
      throw new Error('Failed to delete location')
    }
  }
  
  // Set a location as default for its type
  static async setDefaultLocation(locationId: string): Promise<void> {
    try {
      const location = await this.getLocation(locationId)
      if (!location) {
        throw new Error('Location not found')
      }
      
      // Unset other defaults of the same type
      await this.unsetOtherDefaults(location.userId, location.type)
      
      // Set this location as default
      await updateDoc(doc(db, 'locations', locationId), {
        isDefault: true,
        updatedAt: new Date()
      })
      
      console.log('✅ Location set as default:', locationId)
    } catch (error) {
      console.error('❌ Error setting default location:', error)
      throw new Error('Failed to set default location')
    }
  }
  
  // Get user's default locations by type
  static async getDefaultLocations(userId: string): Promise<SavedLocation[]> {
    try {
      const locationsRef = collection(db, 'locations')
      const q = query(
        locationsRef, 
        where('userId', '==', userId),
        where('isDefault', '==', true)
      )
      const querySnapshot = await getDocs(q)
      
      const locations: SavedLocation[] = []
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        locations.push(convertTimestamps(data))
      })
      
      return locations
    } catch (error) {
      console.error('❌ Error fetching default locations:', error)
      throw new Error('Failed to fetch default locations')
    }
  }
  
  // Get user's default location for a specific type
  static async getDefaultLocation(userId: string, type: 'home' | 'work' | 'school'): Promise<SavedLocation | null> {
    try {
      const locationsRef = collection(db, 'locations')
      const q = query(
        locationsRef, 
        where('userId', '==', userId),
        where('type', '==', type),
        where('isDefault', '==', true)
      )
      const querySnapshot = await getDocs(q)
      
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0]
        const data = doc.data()
        return convertTimestamps(data)
      }
      
      return null
    } catch (error) {
      console.error('❌ Error fetching default location:', error)
      throw new Error('Failed to fetch default location')
    }
  }
  
  // Private method to unset other default locations of the same type
  private static async unsetOtherDefaults(userId: string, type: string): Promise<void> {
    try {
      const locationsRef = collection(db, 'locations')
      const q = query(
        locationsRef, 
        where('userId', '==', userId),
        where('type', '==', type),
        where('isDefault', '==', true)
      )
      const querySnapshot = await getDocs(q)
      
      const updatePromises = querySnapshot.docs.map(doc => 
        updateDoc(doc.ref, { 
          isDefault: false,
          updatedAt: new Date()
        })
      )
      
      await Promise.all(updatePromises)
    } catch (error) {
      console.error('❌ Error unsetting other defaults:', error)
      throw new Error('Failed to unset other default locations')
    }
  }
  
  // Save location for student admission (specific use case)
  static async saveStudentLocation(
    studentId: string,
    locationType: 'pickup' | 'drop',
    address: string,
    coordinates: Location
  ): Promise<string> {
    try {
      const locationId = `student_${studentId}_${locationType}_${Date.now()}`
      const now = new Date()
      
      const locationData = {
        id: locationId,
        studentId,
        locationType,
        address,
        coordinates,
        createdAt: now,
        updatedAt: now
      }
      
      await setDoc(doc(db, 'studentLocations', locationId), locationData)
      
      console.log('✅ Student location saved successfully:', locationId)
      return locationId
    } catch (error) {
      console.error('❌ Error saving student location:', error)
      throw new Error('Failed to save student location')
    }
  }
  
  // Get student locations
  static async getStudentLocations(studentId: string): Promise<{
    pickup?: { address: string; coordinates: Location };
    drop?: { address: string; coordinates: Location };
  }> {
    try {
      const locationsRef = collection(db, 'studentLocations')
      const q = query(locationsRef, where('studentId', '==', studentId))
      const querySnapshot = await getDocs(q)
      
      const result: {
        pickup?: { address: string; coordinates: Location };
        drop?: { address: string; coordinates: Location };
      } = {}
      
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        if (data.locationType === 'pickup') {
          result.pickup = {
            address: data.address,
            coordinates: data.coordinates
          }
        } else if (data.locationType === 'drop') {
          result.drop = {
            address: data.address,
            coordinates: data.coordinates
          }
        }
      })
      
      return result
    } catch (error) {
      console.error('❌ Error fetching student locations:', error)
      throw new Error('Failed to fetch student locations')
    }
  }
} 