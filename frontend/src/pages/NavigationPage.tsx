import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Navigation, Clock, MapPin, Car, Phone, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ParkingLocation } from '@/lib/api';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

const MAPBOX_TOKEN_KEY = 'mapbox_token';

export default function NavigationPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  
  const parkingLocation = location.state?.location as ParkingLocation | undefined;
  const userLocation = location.state?.userLocation as { lat: number; lng: number } | undefined;
  
  const [eta, setEta] = useState<string>('Calculating...');
  const [distance, setDistance] = useState<string>('--');
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    if (!mapContainer.current || !parkingLocation || !userLocation) return;

    const mapboxToken = localStorage.getItem(MAPBOX_TOKEN_KEY);
    if (!mapboxToken) {
      navigate('/');
      return;
    }

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/navigation-night-v1',
      center: [userLocation.lng, userLocation.lat],
      zoom: 14,
      pitch: 60,
      bearing: 0,
    });

    // User marker
    const userEl = document.createElement('div');
    userEl.innerHTML = `
      <div style="
        width: 24px;
        height: 24px;
        background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%);
        border-radius: 50%;
        border: 4px solid white;
        box-shadow: 0 0 20px rgba(59, 130, 246, 0.5);
      "></div>
    `;
    new mapboxgl.Marker({ element: userEl })
      .setLngLat([userLocation.lng, userLocation.lat])
      .addTo(map.current);

    // Destination marker
    const destEl = document.createElement('div');
    destEl.innerHTML = `
      <div style="
        width: 48px;
        height: 48px;
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        border-radius: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 20px rgba(16, 185, 129, 0.4);
        border: 3px solid white;
      ">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
      </div>
    `;
    new mapboxgl.Marker({ element: destEl, anchor: 'bottom' })
      .setLngLat([parkingLocation.geo.coordinates[0], parkingLocation.geo.coordinates[1]])
      .addTo(map.current);

    // Get route
    const getRoute = async () => {
      try {
        const query = await fetch(
          `https://api.mapbox.com/directions/v5/mapbox/driving/${userLocation.lng},${userLocation.lat};${parkingLocation.geo.coordinates[0]},${parkingLocation.geo.coordinates[1]}?steps=true&geometries=geojson&access_token=${mapboxToken}`,
          { method: 'GET' }
        );
        const json = await query.json();
        const route = json.routes[0];
        
        if (route) {
          const durationMinutes = Math.round(route.duration / 60);
          const distanceKm = (route.distance / 1000).toFixed(1);
          
          setEta(`${durationMinutes} min`);
          setDistance(`${distanceKm} km`);

          const geojson: GeoJSON.Feature = {
            type: 'Feature',
            properties: {},
            geometry: route.geometry,
          };

          if (map.current?.getSource('route')) {
            (map.current.getSource('route') as mapboxgl.GeoJSONSource).setData(geojson);
          } else {
            map.current?.addLayer({
              id: 'route',
              type: 'line',
              source: {
                type: 'geojson',
                data: geojson,
              },
              layout: {
                'line-join': 'round',
                'line-cap': 'round',
              },
              paint: {
                'line-color': '#3b82f6',
                'line-width': 6,
                'line-opacity': 0.8,
              },
            });

            // Add route glow
            map.current?.addLayer({
              id: 'route-glow',
              type: 'line',
              source: {
                type: 'geojson',
                data: geojson,
              },
              layout: {
                'line-join': 'round',
                'line-cap': 'round',
              },
              paint: {
                'line-color': '#3b82f6',
                'line-width': 12,
                'line-opacity': 0.3,
                'line-blur': 3,
              },
            }, 'route');
          }

          // Fit bounds
          const coordinates = route.geometry.coordinates;
          const bounds = coordinates.reduce((bounds: mapboxgl.LngLatBounds, coord: [number, number]) => {
            return bounds.extend(coord);
          }, new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]));

          map.current?.fitBounds(bounds, { padding: 100, duration: 1000 });
        }
      } catch (error) {
        console.error('Error fetching route:', error);
        setEta('5 min');
        setDistance('2.3 km');
      }
    };

    map.current.on('load', getRoute);

    return () => {
      map.current?.remove();
    };
  }, [parkingLocation, userLocation, navigate]);

  const handleStartNavigation = () => {
    setIsNavigating(true);
    // In a real app, this would start turn-by-turn navigation
    // For demo, we'll open Google Maps
    if (parkingLocation) {
      const url = `https://www.google.com/maps/dir/?api=1&destination=${parkingLocation.geo.coordinates[1]},${parkingLocation.geo.coordinates[0]}&travelmode=driving`;
      window.open(url, '_blank');
    }
  };

  if (!parkingLocation || !userLocation) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-limited mx-auto mb-4" />
          <p className="text-muted-foreground">Navigation data not available</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/')}>
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-background relative">
      {/* Map */}
      <div ref={mapContainer} className="absolute inset-0" />

      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 p-4 z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-12 h-12 rounded-xl bg-card/95 backdrop-blur-xl border border-border flex items-center justify-center shadow-lg hover:bg-card transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex-1 bg-card/95 backdrop-blur-xl rounded-xl border border-border p-4 shadow-lg"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-available/20 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-available" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{parkingLocation.name}</div>
                <div className="text-sm text-muted-foreground truncate">{parkingLocation.address}</div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Bottom Panel */}
      <motion.div
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        className="absolute bottom-0 left-0 right-0 bg-card rounded-t-3xl border-t border-border shadow-2xl"
      >
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-12 h-1.5 bg-border rounded-full" />
        </div>

        <div className="px-6 pb-8">
          {/* ETA and Distance */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-secondary/50 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">ETA</span>
              </div>
              <div className="text-2xl font-bold text-foreground">{eta}</div>
            </div>
            <div className="bg-secondary/50 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <Navigation className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Distance</span>
              </div>
              <div className="text-2xl font-bold text-foreground">{distance}</div>
            </div>
          </div>

          {/* Parking Info */}
          <div className="flex items-center gap-4 mb-6 p-4 bg-available/10 rounded-2xl border border-available/20">
            <div className="w-12 h-12 rounded-xl bg-available/20 flex items-center justify-center">
              <Car className="w-6 h-6 text-available" />
            </div>
            <div className="flex-1">
              <div className="text-sm text-muted-foreground">Available Slots</div>
              <div className="text-xl font-bold text-available">{parkingLocation.availableSlots} slots</div>
            </div>
            <div className="text-right">
              <div className="text-sm text-muted-foreground">Rate</div>
              <div className="text-xl font-bold">₹{parkingLocation.baseRate}/hr</div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button variant="outline" size="lg" className="flex-1">
              <Phone className="w-5 h-5 mr-2" />
              Call
            </Button>
            <Button
              variant="premium"
              size="lg"
              className="flex-1"
              onClick={handleStartNavigation}
            >
              <Navigation className="w-5 h-5 mr-2" />
              Start Navigation
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
