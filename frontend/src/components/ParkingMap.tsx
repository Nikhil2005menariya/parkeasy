import React, { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { ParkingLocation, HeatmapPoint } from '@/lib/api';

interface ParkingMapProps {
  parkingLocations: ParkingLocation[];
  userLocation: { lat: number; lng: number } | null;
  selectedLocation: ParkingLocation | null;
  onSelectLocation: (location: ParkingLocation) => void;
  mapboxToken: string;
  heatmapData?: HeatmapPoint[];
}

export default function ParkingMap({
  parkingLocations,
  userLocation,
  selectedLocation,
  onSelectLocation,
  mapboxToken,
  heatmapData = [],
}: ParkingMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null);

  const getAvailabilityColor = (available: number, total: number): string => {
    const ratio = available / total;
    if (ratio > 0.5) return '#10b981'; // available (green)
    if (ratio > 0.2) return '#f59e0b'; // limited (yellow)
    return '#f43f5e'; // full (red)
  };

  const createMarkerElement = (location: ParkingLocation, isSelected: boolean): HTMLDivElement => {
    const el = document.createElement('div');
    const color = getAvailabilityColor(location.availableSlots, location.totalSlots);
    
    el.innerHTML = `
      <div class="parking-marker ${isSelected ? 'selected' : ''}" style="
        display: flex;
        flex-direction: column;
        align-items: center;
        cursor: pointer;
        transition: transform 0.2s ease;
      ">
        <div style="
          width: ${isSelected ? '56px' : '48px'};
          height: ${isSelected ? '56px' : '48px'};
          background: linear-gradient(135deg, ${color} 0%, ${color}cc 100%);
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 20px ${color}66;
          border: 3px solid ${isSelected ? '#fff' : 'rgba(255,255,255,0.3)'};
          transform: ${isSelected ? 'scale(1.1)' : 'scale(1)'};
          transition: all 0.3s ease;
        ">
          <span style="
            color: white;
            font-weight: 700;
            font-size: ${isSelected ? '16px' : '14px'};
            font-family: 'Space Grotesk', sans-serif;
          ">${location.availableSlots}</span>
        </div>
        <div style="
          width: 0;
          height: 0;
          border-left: 8px solid transparent;
          border-right: 8px solid transparent;
          border-top: 10px solid ${color};
          margin-top: -2px;
        "></div>
        ${isSelected ? `
          <div style="
            margin-top: 8px;
            padding: 8px 12px;
            background: rgba(15, 23, 42, 0.95);
            border-radius: 8px;
            white-space: nowrap;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255,255,255,0.1);
          ">
            <div style="color: white; font-size: 13px; font-weight: 600;">${location.name}</div>
            <div style="color: rgba(255,255,255,0.6); font-size: 11px;">₹${location.baseRate}/hr</div>
          </div>
        ` : ''}
      </div>
    `;
    
    return el;
  };

  const createUserMarkerElement = (): HTMLDivElement => {
    const el = document.createElement('div');
    el.innerHTML = `
      <div style="position: relative;">
        <div style="
          width: 24px;
          height: 24px;
          background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%);
          border-radius: 50%;
          border: 4px solid white;
          box-shadow: 0 0 20px rgba(59, 130, 246, 0.5);
        "></div>
        <div style="
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: rgba(59, 130, 246, 0.2);
          animation: pulse 2s ease-in-out infinite;
        "></div>
      </div>
      <style>
        @keyframes pulse {
          0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
          50% { transform: translate(-50%, -50%) scale(1.5); opacity: 0; }
        }
      </style>
    `;
    return el;
  };

  useEffect(() => {
    if (!mapContainer.current || !mapboxToken) return;

    mapboxgl.accessToken = mapboxToken;

    const initialCenter = userLocation 
      ? [userLocation.lng, userLocation.lat] 
      : [72.8777, 19.0760]; // Mumbai default

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: initialCenter as [number, number],
      zoom: 13,
      pitch: 45,
    });

    map.current.addControl(
      new mapboxgl.NavigationControl({ visualizePitch: true }),
      'bottom-right'
    );

    map.current.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
        showUserHeading: true,
      }),
      'bottom-right'
    );

    // Add heatmap layer on load
    map.current.on('load', () => {
      if (heatmapData.length > 0) {
        addHeatmapLayer();
      }
    });

    return () => {
      map.current?.remove();
    };
  }, [mapboxToken]);

  // Add/update heatmap layer
  const addHeatmapLayer = () => {
    if (!map.current || heatmapData.length === 0) return;

    // Remove existing heatmap if it exists
    if (map.current.getLayer('parking-heatmap')) {
      map.current.removeLayer('parking-heatmap');
    }
    if (map.current.getSource('parking-heat')) {
      map.current.removeSource('parking-heat');
    }

    map.current.addSource('parking-heat', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: heatmapData.map(point => ({
          type: 'Feature' as const,
          properties: { intensity: point.intensity, name: point.name },
          geometry: { type: 'Point' as const, coordinates: [point.lng, point.lat] },
        })),
      },
    });

    map.current.addLayer({
      id: 'parking-heatmap',
      type: 'heatmap',
      source: 'parking-heat',
      paint: {
        'heatmap-weight': ['get', 'intensity'],
        'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 15, 3],
        'heatmap-color': [
          'interpolate',
          ['linear'],
          ['heatmap-density'],
          0, 'rgba(0, 0, 0, 0)',
          0.1, 'rgb(16, 185, 129)',
          0.3, 'rgb(245, 158, 11)',
          0.6, 'rgb(245, 158, 11)',
          0.8, 'rgb(239, 68, 68)',
          1, 'rgb(239, 68, 68)',
        ],
        'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 30, 15, 80],
        'heatmap-opacity': 0.6,
      },
    }, 'waterway-label');
  };

  // Update heatmap when data changes
  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return;
    addHeatmapLayer();
  }, [heatmapData]);

  // Update user marker
  useEffect(() => {
    if (!map.current || !userLocation) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.setLngLat([userLocation.lng, userLocation.lat]);
    } else {
      userMarkerRef.current = new mapboxgl.Marker({
        element: createUserMarkerElement(),
        anchor: 'center',
      })
        .setLngLat([userLocation.lng, userLocation.lat])
        .addTo(map.current);
    }
  }, [userLocation]);

  // Update parking markers
  useEffect(() => {
    if (!map.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add new markers
    parkingLocations.forEach(location => {
      const isSelected = selectedLocation?._id === location._id;
      const el = createMarkerElement(location, isSelected);
      
      el.addEventListener('click', () => {
        onSelectLocation(location);
      });

      const marker = new mapboxgl.Marker({
        element: el,
        anchor: 'bottom',
      })
        .setLngLat([location.geo.coordinates[0], location.geo.coordinates[1]])
        .addTo(map.current!);

      markersRef.current.push(marker);
    });
  }, [parkingLocations, selectedLocation, onSelectLocation]);

  // Fly to selected location
  useEffect(() => {
    if (!map.current || !selectedLocation) return;

    map.current.flyTo({
      center: [selectedLocation.geo.coordinates[0], selectedLocation.geo.coordinates[1]],
      zoom: 15,
      pitch: 60,
      duration: 1500,
    });
  }, [selectedLocation]);

  return (
    <div ref={mapContainer} className="absolute inset-0" />
  );
}
