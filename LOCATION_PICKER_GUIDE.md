# Location Picker Feature Guide

## Overview
The Location Picker is an intelligent search component that allows students to select real locations for their pickup and drop points during admission. It uses geocoding to provide accurate coordinates for map tracking.

## Features

### 🔍 **Smart Search**
- **Real-time search** using OpenStreetMap Nominatim API
- **Debounced input** (500ms delay) to reduce API calls
- **Country-specific results** (India-focused)
- **Minimum 3 characters** required to start search

### 🚀 **Quick Options**
- **Predefined buttons** for common location types:
  - 🏠 Home
  - 🏫 School  
  - 🏢 Office
  - 🛍️ Mall
  - 🏥 Hospital
  - ✈️ Airport
  - 🚉 Railway Station
  - 🚌 Bus Stand

### 📍 **Common Locations**
- **Pre-loaded popular locations** in India:
  - Indira Gandhi International Airport, Delhi
  - Chhatrapati Shivaji Maharaj International Airport, Mumbai
  - Kempegowda International Airport, Bangalore
  - New Delhi Railway Station
  - Mumbai Central Railway Station

### 🗺️ **Map Preview**
- **Real-time map preview** showing selected locations
- **Green marker (P)** for pickup location
- **Red marker (D)** for drop location
- **Automatic map fitting** to show both locations

## How It Works

### 1. **Search Process**
```
User types → Debounced search → API call → Results displayed
```

### 2. **Location Selection**
```
Click suggestion → Coordinates captured → Map updated → Form populated
```

### 3. **Data Storage**
```typescript
{
  pickupLocation: "Indira Gandhi International Airport, Delhi",
  pickupCoordinates: {
    lat: 28.5562,
    lng: 77.1000,
    address: "Indira Gandhi International Airport, Delhi"
  }
}
```

## Technical Implementation

### **API Used**
- **OpenStreetMap Nominatim** (Free, no API key required)
- **Rate limiting**: 1 request per second
- **Country filter**: `countrycodes=in` (India only)

### **Fallback System**
1. **Primary**: OpenStreetMap API
2. **Fallback**: Pre-defined common locations
3. **Error handling**: Graceful degradation

### **Data Flow**
```
LocationPicker → AdmissionForm → Firestore → Map Tracking
```

## Usage in Admission Form

### **Pickup Location**
- Student searches for their home or pickup point
- Can use quick options or type specific address
- Coordinates automatically captured

### **Drop Location**
- Student searches for school or drop point
- Can use quick options or type specific address
- Coordinates automatically captured

### **Map Preview**
- Shows both locations on interactive map
- Helps verify location accuracy
- Updates in real-time as locations are selected

## Benefits

### **For Students**
- ✅ **Easy location selection** with search suggestions
- ✅ **Accurate coordinates** for precise tracking
- ✅ **Visual confirmation** with map preview
- ✅ **Quick options** for common locations

### **For System**
- ✅ **Accurate route planning** with real coordinates
- ✅ **Better tracking** with precise locations
- ✅ **Reduced errors** from manual address entry
- ✅ **Standardized data** format

### **For Drivers**
- ✅ **Precise pickup/drop points** on map
- ✅ **Optimized routes** with accurate coordinates
- ✅ **Real-time navigation** support

## Error Handling

### **API Failures**
- Falls back to common locations
- Shows user-friendly error messages
- Continues to work offline

### **Invalid Locations**
- Validates coordinates before submission
- Shows warning for out-of-bounds locations
- Allows manual override if needed

## Future Enhancements

### **Planned Features**
- [ ] **Recent locations** history
- [ ] **Favorite locations** saving
- [ ] **Voice input** support
- [ ] **Offline location** database
- [ ] **Route preview** between pickup and drop

### **Integration Points**
- [ ] **Google Maps** integration (optional)
- [ ] **WhatsApp location** sharing
- [ ] **GPS current location** detection
- [ ] **Address validation** service

## Configuration

### **Environment Variables**
```env
# Optional: Custom geocoding service
VITE_GEOCODING_API_URL=https://nominatim.openstreetmap.org
VITE_GEOCODING_API_KEY=your_api_key_here
```

### **Customization**
- **Search radius**: Adjustable for different regions
- **Result limit**: Configurable number of suggestions
- **Country codes**: Expandable for multiple countries
- **API endpoints**: Swappable geocoding services

## Support

### **Troubleshooting**
1. **No results**: Check internet connection
2. **Slow search**: API rate limiting in effect
3. **Wrong coordinates**: Verify location selection
4. **Map not loading**: Check MapLibre GL JS setup

### **Contact**
For technical support or feature requests, please contact the development team. 