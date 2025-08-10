export interface AdmissionForm {
  id: string
  applicationNumber: string // New field for automatic numbering
  userEmail: string
  studentName: string
  guardianName: string
  guardianEmail: string
  guardianPhone: string
  alternatePhone: string
  studentClass: string
  schoolId: string // Changed from schoolName to schoolId for better data integrity
  schoolName: string // Keep for backward compatibility
  pickupLocation: string
  dropLocation: string
  pickupCoordinates?: {
    lat: number
    lng: number
    address?: string
  }
  dropCoordinates?: {
    lat: number
    lng: number
    address?: string
  }
  emergencyContact?: string
  medicalConditions?: string
  specialRequirements?: string
  status: 'pending' | 'approved' | 'rejected'
  submittedAt: Date
  reviewedAt?: Date
  reviewedBy?: string
  adminResponse?: string
  monthlyAmount?: number
  rejectionReason?: string
}

export interface ChangeRequest {
  id: string
  userEmail: string
  field: string
  currentValue: string
  newValue: string
  reason: string
  status: 'pending' | 'approved' | 'rejected'
  requestDate: Date
  reviewedAt?: Date
  reviewedBy?: string
  adminResponse?: string
  rejectionReason?: string
}

export interface AdminStats {
  totalUsers: number
  pendingAdmissions: number
  approvedAdmissions: number
  rejectedAdmissions: number
  pendingChangeRequests: number
  totalRevenue: number
  totalSchools: number
  totalDrivers: number
}

// New interfaces for school management
export interface School {
  id: string
  name: string
  address: string
  phoneNumber: string
  email: string
  alternateEmail: string
  serviceEstablished: string
  photos: string[] // Array of photo URLs for Cloudinary
  totalStudents: number
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  createdBy: string
}

export interface Driver {
  id: string
  name: string
  phone: string
  email: string
  licenseNumber: string
  vehicleNumber: string
  vehicleType: string
  experience: number // in years
  photo: string // Driver photo URL
  isActive: boolean
  schoolId: string // Which school this driver serves
  createdAt: Date
  updatedAt: Date
  createdBy: string
}

export interface DriverSchedule {
  id: string
  driverId: string
  schoolId: string
  dayOfWeek: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'
  pickupTime: string // Format: "HH:MM"
  dropTime: string // Format: "HH:MM"
  route: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface SchoolStudent {
  id: string
  userId: string
  userEmail: string
  schoolId: string
  schoolName: string
  studentName: string
  studentClass: string
  guardianName: string
  guardianPhone: string
  alternatePhone: string
  pickupLocation: string
  dropLocation: string
  pickupCoordinates?: {
    lat: number
    lng: number
    address?: string
  }
  dropCoordinates?: {
    lat: number
    lng: number
    address?: string
  }
  monthlyAmount: number
  admissionStatus: 'pending' | 'approved' | 'rejected'
  admissionDate: Date
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface SchoolStats {
  schoolId: string
  schoolName: string
  totalStudents: number
  totalRevenue: number
  pendingAdmissions: number
  approvedAdmissions: number
  totalDrivers: number
  classes: {
    [className: string]: {
      studentCount: number
      revenue: number
    }
  }
}

export interface SearchFilters {
  searchTerm: string
  schoolId?: string
  studentClass?: string
  admissionStatus?: string
  driverId?: string
}

// Notification interfaces
export interface AdminNotification {
  id: string
  type: 'admission_form' | 'student_threshold' | 'school_status_change'
  title: string
  message: string
  schoolId?: string
  schoolName?: string
  studentCount?: number
  threshold?: number
  isRead: boolean
  createdAt: Date
  createdBy: string
}

export interface NotificationThresholds {
  studentCount: number
  enabled: boolean
} 