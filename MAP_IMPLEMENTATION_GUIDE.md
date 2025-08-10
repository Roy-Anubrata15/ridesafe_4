# Map Implementation Guide for Ride Safe

## Overview

This guide explains the complete map implementation for the Ride Safe project, including real-time tracking, route management, and role-based permissions.

## Features Implemented

### 🗺️ **Map Components**
- **MapLibre GL JS** integration with OpenStreetMap tiles
- Custom markers for schools, buses, students, and stops
- Route visualization with polylines
- Real-time location updates
- Interactive popups and click handlers

### 👥 **Role-Based Access**
- **Admin**: Full CRUD operations on schools, routes, buses
- **Driver**: View assigned routes, update bus location, real-time tracking
- **Parent/User**: View child's bus location, route, and attendance management

### 🚌 **Real-Time Features**
- Live bus location tracking
- Attendance management (going/not going)
- Route optimization algorithms
- Real-time map updates

## File Structure

```
src/
├── services/
│   └── mapService.ts              # Map data operations
├── shared/
│   └── components/
│       └── Map.tsx                # Reusable map component
├── features/
│   ├── admin/
│   │   └── components/
│   │       └── MapManagement.tsx  # Admin map management
│   ├── driver/
│   │   └── components/
│   │       └── DriverDashboard.tsx # Driver dashboard with map
│   └── student/
│       └── components/
│           └── tabs/
│               └── TrackingTab.tsx # User tracking with map
├── types/
│   └── index.ts                   # Map-related type definitions
└── firebase/
    └── config.ts                  # Firebase configuration
```

## Setup Instructions

### 1. **Environment Variables**
Ensure you have the following Firebase environment variables:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
```

### 2. **Dependencies**
The following packages are required:
```bash
npm install maplibre-gl @types/maplibre-gl
```

### 3. **Firestore Rules**
Update your Firestore rules with the provided `firestore-rules-fixed.txt` file.

## Data Collections

### **Schools Collection**
```typescript
{
  id: string
  name: string
  address: string
  location: { lat: number, lng: number }
  phoneNumber?: string
  email?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}
```

### **Bus Routes Collection**
```typescript
{
  id: string
  name: string
  schoolId: string
  driverId?: string
  studentIds: string[]
  routePolyline?: string
  stops: Location[]
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}
```

### **Buses Collection**
```typescript
{
  id: string
  routeId: string
  driverId: string
  vehicleNumber: string
  currentLocation: Location
  status: 'active' | 'inactive' | 'maintenance'
  lastUpdated: Date
  createdAt: Date
}
```

### **Attendance Collection**
```typescript
{
  id: string
  studentId: string
  date: string // YYYY-MM-DD
  status: 'going' | 'not_going'
  updatedAt: Date
}
```

## Usage Guide

### **For Admins**

1. **Access Map Management**:
   - Navigate to Admin Dashboard
   - Click on "Map Management" tab

2. **Manage Schools**:
   - Add new schools with coordinates
   - Edit existing school information
   - View all schools on the map

3. **Manage Routes**:
   - Create bus routes with stops
   - Assign drivers to routes
   - View route visualization

4. **Manage Buses**:
   - Add buses to routes
   - Track bus locations
   - Monitor bus status

### **For Drivers**

1. **Access Driver Dashboard**:
   - Navigate to `/driver` route
   - View assigned routes and stops

2. **Update Location**:
   - Manual location update via coordinates
   - Automatic location simulation (for testing)
   - Real-time location tracking

3. **View Route Information**:
   - See all stops on the route
   - View school information
   - Monitor bus status

### **For Parents/Users**

1. **Access Tracking**:
   - Navigate to User Dashboard
   - Click on "Tracking" tab

2. **Manage Attendance**:
   - Mark child as "going" or "not going"
   - View attendance status

3. **Track Bus**:
   - View child's bus location in real-time
   - See pickup and drop locations
   - Monitor route progress

## API Endpoints

### **MapService Methods**

#### Schools
- `getSchools()`: Get all active schools
- `getSchoolById(id)`: Get specific school
- `createSchool(data)`: Create new school
- `updateSchool(id, updates)`: Update school

#### Routes
- `getRoutes()`: Get all active routes
- `getRoutesBySchool(schoolId)`: Get routes for school
- `getRoutesByDriver(driverId)`: Get routes for driver
- `createRoute(data)`: Create new route
- `updateRoute(id, updates)`: Update route

#### Buses
- `getBuses()`: Get all active buses
- `getBusByDriver(driverId)`: Get bus for driver
- `updateBusLocation(busId, location)`: Update bus location

#### Attendance
- `getAttendanceByDate(date)`: Get attendance for date
- `getAttendanceByStudent(studentId, date)`: Get student attendance
- `updateAttendance(data)`: Update attendance

#### Real-time Listeners
- `subscribeToBusLocation(busId, callback)`: Listen to bus location changes
- `subscribeToRouteUpdates(routeId, callback)`: Listen to route changes

## Route Optimization

The system includes a simple nearest neighbor algorithm for route optimization:

```typescript
MapService.optimizeRoute(stops: Location[]): Location[]
```

This algorithm:
1. Starts with the first stop
2. Finds the nearest unvisited stop
3. Continues until all stops are visited
4. Returns optimized route order

## Security & Permissions

### **Firestore Rules**
- **Admins**: Full access to all map data
- **Drivers**: Read access to assigned routes, update own bus location
- **Parents**: Read access to child's route, update child's attendance

### **Frontend Permissions**
- Role-based component rendering
- Data filtering based on user role
- Secure API calls with proper authentication

## Performance Considerations

### **Efficient Data Loading**
- Use Firestore queries with proper filters
- Implement pagination for large datasets
- Cache frequently accessed data

### **Real-time Updates**
- Use Firestore onSnapshot for real-time data
- Debounce location updates to reduce API calls
- Implement proper cleanup for listeners

### **Map Performance**
- Limit marker count on large datasets
- Use clustering for dense marker areas
- Optimize route rendering with simplified geometries

## Testing

### **Manual Testing Scenarios**

1. **Admin Flow**:
   - Create a school with coordinates
   - Create a route with stops
   - Assign a bus to the route
   - Verify map displays correctly

2. **Driver Flow**:
   - Login as driver
   - View assigned route
   - Update bus location
   - Verify real-time updates

3. **Parent Flow**:
   - Login as parent
   - Mark child as going
   - View bus tracking
   - Verify attendance updates

### **Data Validation**
- Ensure coordinates are valid (lat: -90 to 90, lng: -180 to 180)
- Validate required fields before saving
- Check for duplicate entries

## Troubleshooting

### **Common Issues**

1. **Map Not Loading**:
   - Check internet connection
   - Verify MapLibre GL CSS is imported
   - Check browser console for errors

2. **Real-time Updates Not Working**:
   - Verify Firestore rules allow read access
   - Check authentication status
   - Ensure proper listener cleanup

3. **Location Updates Failing**:
   - Verify Firestore rules allow write access
   - Check coordinate format
   - Ensure driver has proper permissions

### **Debug Tools**
- Browser developer tools for map debugging
- Firestore console for data inspection
- Firebase Analytics for usage tracking

## Future Enhancements

### **Planned Features**
- Advanced route optimization algorithms
- Geofencing for automatic attendance
- Push notifications for bus arrival
- Offline map support
- Multi-language support

### **Performance Improvements**
- Implement map clustering
- Add route caching
- Optimize marker rendering
- Add map tile caching

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review Firestore rules
3. Verify environment variables
4. Check browser console for errors

## License

This implementation uses:
- MapLibre GL JS (MIT License)
- OpenStreetMap (ODbL License)
- Firebase (Google Terms of Service) 