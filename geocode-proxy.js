import express from 'express';
import fetch from 'node-fetch'; // npm install node-fetch@2
import cors from 'cors';

const app = express();
const PORT = 5001;

app.use(cors());

// Test endpoint to verify proxy is working
app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'Proxy is working!', 
    timestamp: new Date().toISOString(),
    ip: req.ip
  });
});

app.get('/api/geocode', async (req, res) => {
  const { address, ...rest } = req.query;
  if (!address) return res.status(400).json({ error: 'Missing address' });

  const params = new URLSearchParams({
    format: 'json',
    q: address,
    limit: '1',
    ...rest,
  });
  const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'ridesafe-app/1.0 (your@email.com)',
        'Accept-Language': 'en',
      },
    });
    if (!response.ok) throw new Error('Nominatim error');
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add reverse geocoding endpoint for better accuracy
app.get('/api/reverse-geocode', async (req, res) => {
  const { lat, lon, zoom = '18' } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: 'Missing lat or lon' });

  const params = new URLSearchParams({
    format: 'json',
    lat: lat,
    lon: lon,
    zoom: zoom,
    addressdetails: '1',
    extratags: '1',
    namedetails: '1',
    accept_language: 'en',
  });
  const url = `https://nominatim.openstreetmap.org/reverse?${params.toString()}`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'ridesafe-app/1.0 (your@email.com)',
        'Accept-Language': 'en',
      },
    });
    if (!response.ok) throw new Error('Nominatim reverse geocoding error');
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Geocode proxy running on http://0.0.0.0:${PORT}`);
  console.log(`Accessible from mobile at: http://192.168.0.102:${PORT}`);
});