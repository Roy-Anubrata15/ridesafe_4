import { Location } from '../types'

// Enhanced geocoding service optimized for Kolkata addresses with complete details
export class GeocodingService {
  
  // Kolkata-specific geocoding with maximum detail
  static async geocodeAddress(address: string): Promise<Location[]> {
    try {
      console.log('🔍 Searching for address:', address);
      
      // Try network IP first, then fallback to localhost, then direct API
      const urls = [
        `http://192.168.0.102:5001/api/geocode?address=${encodeURIComponent(address)}&limit=25&addressdetails=1&countrycodes=in&extratags=1&namedetails=1&accept-language=en&bounded=1&viewbox=88.2636,22.4500,88.4500,22.6500&bounded=1`,
        `http://localhost:5001/api/geocode?address=${encodeURIComponent(address)}&limit=25&addressdetails=1&countrycodes=in&extratags=1&namedetails=1&accept-language=en&bounded=1&viewbox=88.2636,22.4500,88.4500,22.6500&bounded=1`,
        // Direct Nominatim API as fallback
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=25&addressdetails=1&countrycodes=in&extratags=1&namedetails=1&accept-language=en&bounded=1&viewbox=88.2636,22.4500,88.4500,22.6500&bounded=1`
      ];
      
      let response = null;
      let lastError = null;
      
      for (const url of urls) {
        try {
          const isDirect = url.includes('nominatim.openstreetmap.org');
          console.log(`🔄 Trying: ${isDirect ? 'Direct API' : url.includes('192.168.0.102') ? 'Network IP' : 'Localhost'}`);
          
          response = await fetch(url, {
            headers: isDirect ? {
              'User-Agent': 'ridesafe-app/1.0 (your@email.com)',
              'Accept-Language': 'en',
            } : {}
          });
          
          if (response.ok) break;
        } catch (error) {
          console.log(`❌ Failed: ${url.includes('nominatim.openstreetmap.org') ? 'Direct API' : url.includes('192.168.0.102') ? 'Network IP' : 'Localhost'}`);
          lastError = error;
        }
      }
      
      if (!response || !response.ok) {
        console.error('❌ All geocoding attempts failed:', lastError);
        throw new Error(`Geocoding request failed: ${response?.status || 'Network error'}`)
      }
      
      const data = await response.json()
      console.log('✅ Geocoding results:', data.length, 'locations found');
      return data.map((item: any) => ({
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        address: item.display_name,
        importance: item.importance || 0,
        type: item.type || 'unknown',
        addressDetails: item.address || {}
      }))
    } catch (error) {
      console.error('❌ Geocoding error:', error)
      return []
    }
  }

  // High-precision reverse geocoding for exact coordinates in Kolkata
  static async reverseGeocode(lat: number, lng: number): Promise<Location | null> {
    try {
      console.log('🔍 Reverse geocoding for coordinates:', lat, lng);
      
      // Try network IP first, then fallback to localhost, then direct API
      const urls = [
        `http://192.168.0.102:5001/api/reverse-geocode?lat=${lat}&lon=${lng}&zoom=18`,
        `http://localhost:5001/api/reverse-geocode?lat=${lat}&lon=${lng}&zoom=18`,
        // Direct Nominatim API as fallback
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&extratags=1&namedetails=1&accept-language=en`
      ];
      
      let response = null;
      let lastError = null;
      
      for (const url of urls) {
        try {
          const isDirect = url.includes('nominatim.openstreetmap.org');
          console.log(`🔄 Trying reverse geocoding: ${isDirect ? 'Direct API' : url.includes('192.168.0.102') ? 'Network IP' : 'Localhost'}`);
          
          response = await fetch(url, {
            headers: isDirect ? {
              'User-Agent': 'ridesafe-app/1.0 (your@email.com)',
              'Accept-Language': 'en',
            } : {}
          });
          
          if (response.ok) break;
        } catch (error) {
          console.log(`❌ Failed reverse geocoding: ${url.includes('nominatim.openstreetmap.org') ? 'Direct API' : url.includes('192.168.0.102') ? 'Network IP' : 'Localhost'}`);
          lastError = error;
        }
      }
      
      if (!response || !response.ok) {
        console.error('❌ All reverse geocoding attempts failed:', lastError);
        throw new Error(`Reverse geocoding request failed: ${response?.status || 'Network error'}`)
      }
      
      const data = await response.json()
      console.log('✅ Reverse geocoding result:', data.display_name);
      return {
        lat: parseFloat(data.lat),
        lng: parseFloat(data.lon),
        address: data.display_name,
        addressDetails: data.address || {}
      } as Location
    } catch (error) {
      console.error('❌ Reverse geocoding error:', error)
      return null
    }
  }

  // Enhanced current location with multiple GPS services and better accuracy
  static async getCurrentLocation(): Promise<Location | null> {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        console.error('Geolocation is not supported by this browser')
        resolve(null)
        return
      }

      let attempts = 0
      const maxAttempts = 3
      let bestLocation: any = null
      let bestAccuracy = Infinity

      const tryGetLocation = () => {
        attempts++
        console.log(`GPS Attempt ${attempts}/${maxAttempts}`)

        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude, accuracy } = position.coords
            
            console.log(`GPS Result - Lat: ${latitude}, Lng: ${longitude}, Accuracy: ${accuracy}m`)
            
            // Track the best location we've found
            if (accuracy < bestAccuracy) {
              bestAccuracy = accuracy
              bestLocation = { latitude, longitude, accuracy }
            }

            // If accuracy is good enough, proceed immediately
            if (accuracy <= 20) {
              console.log('High accuracy GPS fix obtained!')
              await processLocation(latitude, longitude, accuracy)
              return
            }

            // If we have a decent location and this is our last attempt, use it
            if (attempts >= maxAttempts && bestLocation) {
              console.log('Using best available GPS location')
              await processLocation(bestLocation.latitude, bestLocation.longitude, bestLocation.accuracy)
              return
            }

            // If accuracy is poor, try again
            if (accuracy > 50 && attempts < maxAttempts) {
              console.log('Poor accuracy, retrying...')
              setTimeout(tryGetLocation, 2000) // Wait 2 seconds before retry
            } else if (attempts >= maxAttempts) {
              // Use the best location we found
              if (bestLocation) {
                await processLocation(bestLocation.latitude, bestLocation.longitude, bestLocation.accuracy)
              } else {
                resolve(null)
              }
            }
          },
          async (error) => {
            console.error(`GPS Error (Attempt ${attempts}):`, error)
            
            if (attempts < maxAttempts) {
              // Try again with different options
              setTimeout(() => tryGetLocation(), 1000)
            } else {
              // All attempts failed, try IP-based location as fallback
              console.log('GPS failed, trying IP-based location...')
              const ipLocation = await this.getIPBasedLocation()
              resolve(ipLocation)
            }
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0 // Don't use cached position
          }
        )
      }

      const processLocation = async (lat: number, lng: number, accuracy: number) => {
        try {
          // First try reverse geocoding
          const location = await this.reverseGeocode(lat, lng)
          
          if (location) {
            console.log('Reverse geocoding successful:', location.address)
            resolve(location)
          } else {
            // Fallback to coordinates with accuracy info
            resolve({
              lat: lat,
              lng: lng,
              address: `Current Location (${lat.toFixed(6)}, ${lng.toFixed(6)}) - GPS Accuracy: ${accuracy}m`
            })
          }
        } catch (error) {
          console.error('Error processing location:', error)
          resolve({
            lat: lat,
            lng: lng,
            address: `Current Location (${lat.toFixed(6)}, ${lng.toFixed(6)}) - GPS Accuracy: ${accuracy}m`
          })
        }
      }

      // Start the location detection process
      tryGetLocation()
    })
  }

  // IP-based location fallback
  static async getIPBasedLocation(): Promise<Location | null> {
    try {
      console.log('Getting IP-based location...')
      
      // Try multiple IP geolocation services
      const services = [
        'https://ipapi.co/json/',
        'https://ipinfo.io/json',
        'https://api.ipify.org?format=json'
      ]

      for (const service of services) {
        try {
          const controller = new AbortController()
          const timeoutId = setTimeout(() => controller.abort(), 5000)
          const response = await fetch(service, { signal: controller.signal })
          clearTimeout(timeoutId)
          if (response.ok) {
            const data = await response.json()
            
            if (data.lat && data.lon) {
              console.log('IP location found:', data)
              return {
                lat: parseFloat(data.lat),
                lng: parseFloat(data.lon),
                address: `${data.city || 'Unknown City'}, ${data.region || 'Unknown Region'}, ${data.country || 'Unknown Country'}`
              }
            }
          }
        } catch (error) {
          console.log(`IP service ${service} failed:`, error)
          continue
        }
      }

      console.log('All IP services failed')
      return null
    } catch (error) {
      console.error('IP-based location error:', error)
      return null
    }
  }

  // Enhanced location with manual confirmation and better error handling
  static async getCurrentLocationWithConfirmation(): Promise<Location | null> {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        console.error('❌ Geolocation is not supported by this browser')
        resolve(null)
        return
      }

      // Show user feedback
      console.log('🔍 Getting your current location...')
      console.log('📱 Please ensure location services are enabled')
      console.log('🌐 Make sure you\'re connected to the internet')

      let locationAttempts = 0
      const maxLocationAttempts = 3

      const attemptLocation = () => {
        locationAttempts++
        console.log(`📍 Location attempt ${locationAttempts}/${maxLocationAttempts}`)

        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude, accuracy } = position.coords
            
            console.log(`✅ Location found!`)
            console.log(`📍 Coordinates: ${latitude}, ${longitude}`)
            console.log(`🎯 Accuracy: ${accuracy} meters`)
            
            // Provide user feedback based on accuracy
            if (accuracy <= 10) {
              console.log('🎉 Excellent accuracy! (< 10m)')
            } else if (accuracy <= 25) {
              console.log('👍 Good accuracy! (< 25m)')
            } else if (accuracy <= 50) {
              console.log('⚠️ Fair accuracy (< 50m) - may need manual adjustment')
            } else {
              console.log('⚠️ Poor accuracy (> 50m) - consider manual entry')
            }

            try {
              // Try to get detailed address with retry logic
              let location = null
              let retryCount = 0
              const maxRetries = 3
              
              while (!location && retryCount < maxRetries) {
                try {
                  console.log(`🔄 Attempting reverse geocoding (attempt ${retryCount + 1})...`)
                  location = await this.reverseGeocode(latitude, longitude)
                  if (location && location.address) {
                    console.log('🏠 Address found:', location.address)
                    resolve(location)
                    return
                  }
                } catch (error) {
                  console.log(`🔄 Reverse geocoding attempt ${retryCount + 1} failed:`, (error as Error).message)
                  retryCount++
                  if (retryCount < maxRetries) {
                    await new Promise(resolve => setTimeout(resolve, 1000)) // Wait 1 second
                  }
                }
              }
              
              // If reverse geocoding failed, create a meaningful fallback address
              console.log('📍 Using fallback address creation...')
              const areaName = this.getAreaNameFromCoordinates(latitude, longitude)
              const fallbackAddress = `${areaName}, Kolkata, West Bengal, India`
              
              console.log('📍 Using fallback address:', fallbackAddress)
              resolve({
                lat: latitude,
                lng: longitude,
                address: fallbackAddress
              })
              
            } catch (error) {
              console.error('Error getting address:', error)
              const areaName = this.getAreaNameFromCoordinates(latitude, longitude)
              const fallbackAddress = `${areaName}, Kolkata, West Bengal, India`
              
              resolve({
                lat: latitude,
                lng: longitude,
                address: fallbackAddress
              })
            }
          },
          (error) => {
            console.error(`❌ Location error (attempt ${locationAttempts}):`, error)
            
            // Provide helpful error messages
            switch (error.code) {
              case error.PERMISSION_DENIED:
                console.log('🔒 Location permission denied. Please enable location access in your browser settings.')
                break
              case error.POSITION_UNAVAILABLE:
                console.log('📡 Location information unavailable. Check your internet connection and GPS signal.')
                break
              case error.TIMEOUT:
                console.log('⏰ Location request timed out. Please try again.')
                break
              default:
                console.log('❓ Unknown location error. Please try again.')
            }

            if (locationAttempts < maxLocationAttempts) {
              console.log(`🔄 Retrying in 3 seconds... (${locationAttempts + 1}/${maxLocationAttempts})`)
              setTimeout(attemptLocation, 3000)
            } else {
              console.log('❌ All location attempts failed. Please enter location manually.')
              resolve(null)
            }
          },
          {
            enableHighAccuracy: true,
            timeout: 20000, // Increased timeout
            maximumAge: 0
          }
        )
      }

      // Start location detection
      attemptLocation()
    })
  }

  // Advanced search with Kolkata-specific strategies for complete address detection
  static async searchLocations(query: string): Promise<Location[]> {
    const results: Location[] = []
    
    try {
      // Strategy 1: Direct search with Kolkata-specific parameters
      const directResults = await this.geocodeAddress(query)
      results.push(...directResults)
      
      // Strategy 2: If we don't have complete address results, try enhanced queries
      if (!this.hasCompleteAddressResults(results)) {
        const enhancedQueries = this.generateKolkataSpecificQueries(query)
        
        for (const enhancedQuery of enhancedQueries) {
          const enhancedResults = await this.geocodeAddress(enhancedQuery)
          results.push(...enhancedResults)
          
          // Stop if we have good complete address results
          if (this.hasCompleteAddressResults(results)) break
        }
      }
      
      // Strategy 3: Try postal code search if present (Kolkata PIN codes)
      const postalCode = this.extractKolkataPostalCode(query)
      if (postalCode && !this.hasCompleteAddressResults(results)) {
        const postalResults = await this.geocodeAddress(postalCode)
        results.push(...postalResults)
      }
      
      return this.deduplicateAndSortByCompleteness(results)
    } catch (error) {
      console.error('Search locations error:', error)
      return results
    }
  }

  // Generate Kolkata-specific search queries for complete addresses
  private static generateKolkataSpecificQueries(query: string): string[] {
    const queries = []
    
    // Add "Kolkata" for better context if not present
    if (!query.toLowerCase().includes('kolkata') && !query.toLowerCase().includes('calcutta')) {
      queries.push(`${query}, Kolkata`)
      queries.push(`${query}, Calcutta`)
    }
    
    // Kolkata-specific area patterns
    const kolkataAreaPatterns = [
      /([A-Za-z\s]+)\s+(Park|Street|Road|Lane|Avenue|Circus|Square|Market|Bazar|Ghat)/i,
      /([A-Za-z\s]+)\s+(Colony|Nagar|Vihar|Society|Complex|Apartment|Residency)/i,
      /([A-Za-z\s]+)\s+(Sector|Block|Phase|Ward|Division)/i
    ]
    
    for (const pattern of kolkataAreaPatterns) {
      const match = query.match(pattern)
      if (match) {
        queries.push(match[0])
        queries.push(match[1])
      }
    }
    
    // Try with house number patterns specific to Kolkata
    const housePatterns = [
      /(\d+)\s*([A-Za-z\s]+)/, // "123 Main Street"
      /([A-Za-z\s]+)\s*(\d+)/, // "Main Street 123"
      /(House|Flat|Apartment|Room)\s*#?\s*(\d+)/i, // "House 123"
      /(\d+)\s*(House|Flat|Apartment|Room)/i, // "123 House"
      /(Ground|First|Second|Third|Fourth|Fifth)\s*Floor/i, // "First Floor"
      /(A|B|C|D|E|F|G|H|I|J|K|L|M|N|O|P|Q|R|S|T|U|V|W|X|Y|Z)\s*Block/i // "A Block"
    ]
    
    for (const pattern of housePatterns) {
      const match = query.match(pattern)
      if (match) {
        queries.push(match[0])
        queries.push(match[1] + ' ' + match[2])
      }
    }
    
    // Kolkata-specific landmarks and areas
    const kolkataLandmarks = [
      'Park Street', 'Chowringhee', 'Esplanade', 'Dalhousie', 'BBD Bag',
      'Howrah', 'Salt Lake', 'New Town', 'Rajarhat', 'Behala', 'Tollygunge',
      'Garia', 'Jadavpur', 'Lake Gardens', 'Ballygunge', 'Alipore',
      'Tollygunge', 'Golpark', 'Gariahat', 'Rashbehari', 'Bansdroni'
    ]
    
    for (const landmark of kolkataLandmarks) {
      if (query.toLowerCase().includes(landmark.toLowerCase())) {
        queries.push(landmark)
        break
      }
    }
    
    return queries
  }

  // Check if results contain complete address details
  private static hasCompleteAddressResults(results: Location[]): boolean {
    return results.some(result => {
      const details = (result as any).addressDetails
      const address = result.address?.toLowerCase() || ''
      
      // Check for complete address components
      const hasHouseNumber = details?.house_number || details?.house_name
      const hasStreet = details?.road || details?.street
      const hasLocality = details?.suburb || details?.neighbourhood
      const hasCity = details?.city && (details.city.toLowerCase().includes('kolkata') || details.city.toLowerCase().includes('calcutta'))

      
      // Check for Kolkata-specific indicators
      const hasKolkataIndicator = address.includes('kolkata') || address.includes('calcutta')
      const hasDetailedAddress = address.split(',').length >= 4
      
      return hasHouseNumber || (hasStreet && hasLocality && hasCity) || (hasKolkataIndicator && hasDetailedAddress)
    })
  }

  // Extract Kolkata postal codes (700xxx series)
  private static extractKolkataPostalCode(query: string): string | null {
    const postalMatch = query.match(/\b700\d{3}\b/)
    return postalMatch ? postalMatch[0] : null
  }

  // Remove duplicates and sort by address completeness
  private static deduplicateAndSortByCompleteness(locations: Location[]): Location[] {
    const unique = new Map<string, Location>()
    
    locations.forEach(location => {
      const key = `${location.lat.toFixed(6)},${location.lng.toFixed(6)}`
      if (!unique.has(key)) {
        unique.set(key, location)
      }
    })
    
    return Array.from(unique.values()).sort((a, b) => {
      // Calculate completeness score
      const aScore = this.calculateCompletenessScore(a)
      const bScore = this.calculateCompletenessScore(b)
      return bScore - aScore
    })
  }

  // Calculate completeness score for Kolkata addresses
  private static calculateCompletenessScore(location: Location): number {
    let score = 0
    const details = (location as any).addressDetails
    const address = location.address?.toLowerCase() || ''
    
    // House-level indicators (highest priority)
    if (details?.house_number) score += 60
    if (details?.house_name) score += 50
    if ((location as any).type === 'house') score += 45
    if ((location as any).type === 'residential') score += 40
    
    // Address text indicators
    if (address.includes('house')) score += 30
    if (address.includes('flat')) score += 30
    if (address.includes('apartment')) score += 30
    if (address.includes('room')) score += 25
    if (address.includes('floor')) score += 20
    if (address.includes('block')) score += 20
    
    // Street-level indicators
    if (details?.road) score += 20
    if (address.includes('road') || address.includes('street')) score += 15
    if (address.includes('lane') || address.includes('avenue')) score += 15
    if (address.includes('circus') || address.includes('square')) score += 15
    
    // Locality indicators (Kolkata-specific)
    if (details?.suburb) score += 15
    if (address.includes('colony') || address.includes('nagar')) score += 15
    if (address.includes('society') || address.includes('complex')) score += 15
    if (address.includes('park') || address.includes('garden')) score += 10
    
    // Kolkata-specific areas
    const kolkataAreas = [
      'park street', 'chowringhee', 'esplanade', 'dalhousie', 'bbd bag',
      'howrah', 'salt lake', 'new town', 'rajarhat', 'behala', 'tollygunge',
      'garia', 'jadavpur', 'lake gardens', 'ballygunge', 'alipore',
      'golpark', 'gariahat', 'rashbehari', 'bansdroni'
    ]
    
    for (const area of kolkataAreas) {
      if (address.includes(area)) {
        score += 25
        break
      }
    }
    
    // City/State indicators
    if (details?.city && (details.city.toLowerCase().includes('kolkata') || details.city.toLowerCase().includes('calcutta'))) {
      score += 20
    }
    if (details?.state && details.state.toLowerCase().includes('west bengal')) {
      score += 10
    }
    
    // Postal code (Kolkata PIN codes)
    if (details?.postcode && details.postcode.startsWith('700')) {
      score += 15
    }
    
    // Importance score from API (if available)
    if ((location as any).importance) {
      score += (location as any).importance * 15
    }
    
    // Bonus for complete addresses (more comma-separated parts)
    const addressParts = address.split(',').length
    if (addressParts >= 5) score += 20
    else if (addressParts >= 4) score += 15
    else if (addressParts >= 3) score += 10
    
    // Penalize very long addresses (might be too generic)
    if (address.length > 400) score -= 15
    
    return score
  }

  // Validate coordinates with high precision
  static validateCoordinates(lat: number, lng: number): boolean {
    return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
  }

  // Calculate precise distance between two points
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

  // Format address for better display with complete details
  static formatAddress(address: string): string {
    let formatted = address
    
    // Remove duplicate commas
    formatted = formatted.replace(/,\s*,/g, ',')
    
    // Remove trailing comma
    formatted = formatted.replace(/,\s*$/, '')
    
    // Capitalize first letter of each part
    formatted = formatted.split(', ').map(part => 
      part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
    ).join(', ')
    
    return formatted
  }

  // Extract detailed address components for complete Kolkata addresses
  static extractAddressComponents(address: string): {
    houseNumber?: string
    houseName?: string
    street?: string
    locality?: string
    area?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
    floor?: string
    block?: string
    landmark?: string
  } {
    const parts = address.split(', ')
    const components: any = {}
    
    // Look for house number patterns
    const houseNumberPatterns = [
      /(?:House|Flat|Apartment|Room)\s*#?\s*(\d+)/i,
      /(\d+)\s*(?:House|Flat|Apartment|Room)/i,
      /^(\d+)\s+/, // Starts with number
      /\s+(\d+)$/  // Ends with number
    ]
    
    for (const pattern of houseNumberPatterns) {
      const match = address.match(pattern)
      if (match) {
        components.houseNumber = match[1]
        break
      }
    }
    
    // Look for house names
    const houseNamePatterns = [
      /(?:House|Flat|Apartment|Room)\s+([A-Za-z\s]+)/i,
      /([A-Za-z\s]+)\s+(?:House|Flat|Apartment|Room)/i
    ]
    
    for (const pattern of houseNamePatterns) {
      const match = address.match(pattern)
      if (match) {
        components.houseName = match[1].trim()
        break
      }
    }
    
    // Look for floor information
    const floorMatch = address.match(/(Ground|First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth)\s*Floor/i)
    if (floorMatch) {
      components.floor = floorMatch[1] + ' Floor'
    }
    
    // Look for block information
    const blockMatch = address.match(/([A-Z])\s*Block/i)
    if (blockMatch) {
      components.block = blockMatch[1] + ' Block'
    }
    
    // Look for street names
    const streetPatterns = [
      /([A-Za-z\s]+)\s+(Road|Street|Avenue|Lane|Circus|Square|Market|Bazar|Ghat)/i,
      /(Road|Street|Avenue|Lane|Circus|Square|Market|Bazar|Ghat)\s+([A-Za-z\s]+)/i
    ]
    
    for (const pattern of streetPatterns) {
      const match = address.match(pattern)
      if (match) {
        components.street = match[0]
        break
      }
    }
    
    // Look for locality/area names
    const localityPatterns = [
      /([A-Za-z\s]+)\s+(Colony|Nagar|Vihar|Society|Complex|Apartment|Residency)/i,
      /([A-Za-z\s]+)\s+(Sector|Block|Phase|Ward|Division)/i
    ]
    
    for (const pattern of localityPatterns) {
      const match = address.match(pattern)
      if (match) {
        components.locality = match[0]
        break
      }
    }
    
    // Look for Kolkata-specific areas
    const kolkataAreas = [
      'Park Street', 'Chowringhee', 'Esplanade', 'Dalhousie', 'BBD Bag',
      'Howrah', 'Salt Lake', 'New Town', 'Rajarhat', 'Behala', 'Tollygunge',
      'Garia', 'Jadavpur', 'Lake Gardens', 'Ballygunge', 'Alipore',
      'Golpark', 'Gariahat', 'Rashbehari', 'Bansdroni'
    ]
    
    for (const area of kolkataAreas) {
      if (address.toLowerCase().includes(area.toLowerCase())) {
        components.area = area
        break
      }
    }
    
    // Look for landmarks
    const landmarkPatterns = [
      /(?:Near|Opposite|Behind|In front of)\s+([A-Za-z\s]+)/i
    ]
    
    for (const pattern of landmarkPatterns) {
      const match = address.match(pattern)
      if (match) {
        components.landmark = match[0]
        break
      }
    }
    
    // Look for postal code
    const postalMatch = address.match(/\b700\d{3}\b/)
    if (postalMatch) {
      components.postalCode = postalMatch[0]
    }
    
    // Extract city and state from the end
    if (parts.length >= 2) {
      components.city = parts[parts.length - 2]
      components.state = parts[parts.length - 1]
    }
    
    // Extract locality (usually before city)
    if (parts.length >= 3) {
      components.locality = parts[parts.length - 3]
    }
    
    return components
  }

  // Enhanced house detection for Kolkata addresses
  static isHouseLevelAddress(address: string): boolean {
    const lowerAddress = address.toLowerCase()
    const details = this.extractAddressComponents(address)
    
    // Check for house indicators
    const houseIndicators = [
      'house', 'flat', 'apartment', 'room', 'villa', 'bungalow',
      'plot', 'sector', 'block', 'floor', 'wing'
    ]
    
    const hasHouseIndicator = houseIndicators.some(indicator => 
      lowerAddress.includes(indicator)
    )
    
    // Check for house number
    const hasHouseNumber = !!details.houseNumber
    
    // Check for specific street/locality
    const hasSpecificLocation = !!(details.street || details.locality || details.area)
    
    // Check for Kolkata-specific complete address
    const hasKolkataIndicator = lowerAddress.includes('kolkata') || lowerAddress.includes('calcutta')
    const hasDetailedAddress = address.split(',').length >= 4
    
    return hasHouseIndicator || hasHouseNumber || hasSpecificLocation || (hasKolkataIndicator && hasDetailedAddress)
  }

  // Get address completeness level for Kolkata
  static getAddressCompletenessLevel(address: string): 'complete' | 'house' | 'street' | 'locality' | 'area' | 'general' {
    const details = this.extractAddressComponents(address)
    
    // Check for complete address with all components
    const hasHouseNumber = !!details.houseNumber
    const hasStreet = !!details.street
    const hasLocality = !!details.locality
    const hasArea = !!details.area
    const hasCity = details.city && (details.city.toLowerCase().includes('kolkata') || details.city.toLowerCase().includes('calcutta'))
    const hasPostalCode = details.postalCode && details.postalCode.startsWith('700')
    
    if (hasHouseNumber && hasStreet && hasLocality && hasCity && hasPostalCode) {
      return 'complete'
    } else if (hasHouseNumber || this.isHouseLevelAddress(address)) {
      return 'house'
    } else if (hasStreet) {
      return 'street'
    } else if (hasLocality) {
      return 'locality'
    } else if (hasArea) {
      return 'area'
    } else {
      return 'general'
    }
  }

  // Get Kolkata-specific area suggestions
  static getKolkataAreaSuggestions(): string[] {
    return [
      'Park Street, Kolkata',
      'Chowringhee, Kolkata',
      'Esplanade, Kolkata',
      'Dalhousie, Kolkata',
      'BBD Bag, Kolkata',
      'Salt Lake, Kolkata',
      'New Town, Kolkata',
      'Rajarhat, Kolkata',
      'Behala, Kolkata',
      'Tollygunge, Kolkata',
      'Garia, Kolkata',
      'Jadavpur, Kolkata',
      'Lake Gardens, Kolkata',
      'Ballygunge, Kolkata',
      'Alipore, Kolkata',
      'Golpark, Kolkata',
      'Gariahat, Kolkata',
      'Rashbehari, Kolkata',
      'Bansdroni, Kolkata',
      'Howrah, West Bengal'
    ]
  }

  // Helper method to get area name from coordinates
  private static getAreaNameFromCoordinates(lat: number, lng: number): string {
    // Kolkata area mapping based on coordinates
    if (lat >= 22.5 && lat <= 22.6 && lng >= 88.3 && lng <= 88.4) {
      return 'Central Kolkata'
    } else if (lat >= 22.4 && lat <= 22.5 && lng >= 88.3 && lng <= 88.4) {
      return 'South Kolkata'
    } else if (lat >= 22.6 && lat <= 22.7 && lng >= 88.3 && lng <= 88.4) {
      return 'North Kolkata'
    } else if (lat >= 22.5 && lat <= 22.6 && lng >= 88.4 && lng <= 88.5) {
      return 'East Kolkata'
    } else if (lat >= 22.5 && lat <= 22.6 && lng >= 88.2 && lng <= 88.3) {
      return 'West Kolkata'
    } else {
      return 'Kolkata Area'
    }
  }
} 