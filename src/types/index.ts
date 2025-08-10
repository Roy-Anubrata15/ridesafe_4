// User Types
export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: 'user' | 'admin' | 'driver';
  createdAt: Date;
}

// Location Types
export interface Location {
  lat: number;
  lng: number;
  address?: string;
  addressDetails?: {
    house_number?: string;
    road?: string;
    suburb?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
}

// Student Types
export interface Student {
  id: string;
  name: string;
  class: string;
  school: string;
  parentId: string;
  pickupAddress: string;
  pickupLocation?: Location | string; // Can be either Location object or string
  dropLocation?: Location | string;   // Can be either Location object or string
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
  alternatePhone?: string;
  emergencyContact?: string;
  admissionStatus: 'none' | 'pending' | 'approved' | 'rejected';
  status: 'active' | 'inactive';
  createdAt: Date;
}

// Driver Types
export interface Driver {
  id: string;
  name: string;
  phone: string;
  licenseNumber: string;
  vehicleNumber: string;
  experience: string;
  status: 'active' | 'inactive';
  currentLocation?: Location; // Added for real-time tracking
  createdAt: Date;
}

// Admin Types
export interface Admin {
  id: string;
  name: string;
  email: string;
  phone: string;
  adminCode: string;
  status: 'active' | 'inactive';
  createdAt: Date;
}

// Map-specific Types
export interface School {
  id: string;
  name: string;
  address: string;
  location: Location;
  phoneNumber?: string;
  email?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface BusRoute {
  id: string;
  name: string;
  schoolId: string;
  driverId?: string;
  studentIds: string[];
  routePolyline?: string; // Encoded polyline for route display
  stops: Location[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Bus {
  id: string;
  routeId: string;
  driverId: string;
  vehicleNumber: string;
  currentLocation: Location;
  status: 'active' | 'inactive' | 'maintenance';
  lastUpdated: Date;
  createdAt: Date;
}

export interface Attendance {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD format
  status: 'going' | 'not_going';
  updatedAt: Date;
}

// Form Data Types
export interface LoginFormData {
  email: string;
  password: string;
  phone: string;
}

export interface RegisterFormData {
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