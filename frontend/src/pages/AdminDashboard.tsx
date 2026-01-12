import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, TrendingUp, Users, Clock, Car, BarChart3, Map, Loader2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { analyticsApi, Utilization, DemandByHour, HeatmapPoint, parkingApi, ParkingLocation } from '@/lib/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from 'recharts';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MAPBOX_TOKEN } from '@/lib/constants';
import AddLocationModal from '@/components/AddLocationModal';

export default function AdminDashboard() {
  const [locations, setLocations] = useState<ParkingLocation[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string>('');
  const [utilization, setUtilization] = useState<Utilization | null>(null);
  const [demandByHour, setDemandByHour] = useState<DemandByHour[]>([]);
  const [heatmapData, setHeatmapData] = useState<HeatmapPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'analytics' | 'heatmap'>('analytics');
  const [isAddLocationOpen, setIsAddLocationOpen] = useState(false);
  
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchLocations();
    fetchHeatmapData();
  }, []);

  useEffect(() => {
    if (selectedLocationId) {
      fetchAnalytics(selectedLocationId);
    }
  }, [selectedLocationId]);

  // Initialize heatmap
  useEffect(() => {
    if (activeTab !== 'heatmap' || !mapContainer.current || heatmapData.length === 0) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [72.8777, 19.0760],
      zoom: 11,
    });

    map.current.on('load', () => {
      // Add heatmap source
      map.current!.addSource('parking-heat', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: heatmapData.map(point => ({
            type: 'Feature' as const,
            properties: {
              intensity: point.intensity,
              name: point.name,
            },
            geometry: {
              type: 'Point' as const,
              coordinates: [point.lng, point.lat],
            },
          })),
        },
      });

      // Add heatmap layer
      map.current!.addLayer({
        id: 'parking-heatmap',
        type: 'heatmap',
        source: 'parking-heat',
        paint: {
          // Weight based on intensity
          'heatmap-weight': ['get', 'intensity'],
          // Intensity increases with zoom
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 15, 3],
          // Color ramp for heatmap
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(0, 0, 0, 0)',
            0.1, 'rgb(16, 185, 129)', // Green
            0.3, 'rgb(245, 158, 11)', // Yellow
            0.5, 'rgb(245, 158, 11)', // Yellow
            0.7, 'rgb(239, 68, 68)',  // Red
            1, 'rgb(239, 68, 68)',    // Red
          ],
          // Radius
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 30, 15, 60],
          // Opacity
          'heatmap-opacity': 0.8,
        },
      });

      // Add markers for location names
      heatmapData.forEach(point => {
        const el = document.createElement('div');
        el.className = 'heatmap-marker';
        el.innerHTML = `
          <div style="
            padding: 4px 8px;
            background: rgba(15, 23, 42, 0.9);
            border-radius: 6px;
            border: 1px solid rgba(255,255,255,0.1);
            color: white;
            font-size: 11px;
            font-weight: 500;
            white-space: nowrap;
          ">${point.name}</div>
        `;
        
        new mapboxgl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([point.lng, point.lat])
          .addTo(map.current!);
      });
    });

    return () => {
      map.current?.remove();
    };
  }, [activeTab, heatmapData]);

  const fetchLocations = async () => {
    try {
      const data = await parkingApi.getNearby(19.0760, 72.8777);
      setLocations(data);
      if (data.length > 0) {
        setSelectedLocationId(data[0]._id);
      }
    } catch (error) {
      // Mock data
      const mockLocations: ParkingLocation[] = [
        { _id: '1', name: 'Phoenix Marketcity', type: 'MALL', address: 'Kurla', geo: { coordinates: [72.8906, 19.0886] }, totalSlots: 500, availableSlots: 234, baseRate: 60, evSlots: 25 },
        { _id: '2', name: 'High Street Phoenix', type: 'MALL', address: 'Lower Parel', geo: { coordinates: [72.8258, 19.0022] }, totalSlots: 400, availableSlots: 89, baseRate: 80, evSlots: 30 },
        { _id: '3', name: 'BKC Complex', type: 'COMMERCIAL', address: 'BKC', geo: { coordinates: [72.8654, 19.0607] }, totalSlots: 300, availableSlots: 12, baseRate: 100, evSlots: 15 },
      ];
      setLocations(mockLocations);
      setSelectedLocationId(mockLocations[0]._id);
    }
  };

  const fetchHeatmapData = async () => {
    try {
      const data = await analyticsApi.getHeatmap();
      setHeatmapData(data);
    } catch (error) {
      // Mock heatmap
      const mockHeatmap: HeatmapPoint[] = [
        { lat: 19.0886, lng: 72.8906, intensity: 0.8, name: 'Phoenix Marketcity' },
        { lat: 19.0022, lng: 72.8258, intensity: 0.45, name: 'High Street Phoenix' },
        { lat: 19.0607, lng: 72.8654, intensity: 0.95, name: 'BKC Complex' },
        { lat: 19.1870, lng: 72.8376, intensity: 0.25, name: 'Inorbit Mall' },
      ];
      setHeatmapData(mockHeatmap);
    }
  };

  const fetchAnalytics = async (locationId: string) => {
    setIsLoading(true);
    try {
      const [util, demand] = await Promise.all([
        analyticsApi.getUtilization(locationId),
        analyticsApi.getDemandByHour(locationId),
      ]);
      setUtilization(util);
      setDemandByHour(demand);
    } catch (error) {
      // Mock data
      setUtilization({ totalSessions: 1250, totalMinutes: 56250, averageMinutesPerSession: 45 });
      setDemandByHour([
        { hour: 6, sessions: 12 },
        { hour: 7, sessions: 28 },
        { hour: 8, sessions: 45 },
        { hour: 9, sessions: 52 },
        { hour: 10, sessions: 48 },
        { hour: 11, sessions: 55 },
        { hour: 12, sessions: 62 },
        { hour: 13, sessions: 58 },
        { hour: 14, sessions: 42 },
        { hour: 15, sessions: 38 },
        { hour: 16, sessions: 45 },
        { hour: 17, sessions: 68 },
        { hour: 18, sessions: 85 },
        { hour: 19, sessions: 72 },
        { hour: 20, sessions: 55 },
        { hour: 21, sessions: 35 },
        { hour: 22, sessions: 18 },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedLocation = locations.find(l => l._id === selectedLocationId);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-card/95 backdrop-blur-xl border-b border-border">
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-display font-bold">Admin Dashboard</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={() => setIsAddLocationOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Location
            </Button>
            <Button variant="ghost" onClick={() => navigate('/map')}>
              <Map className="w-4 h-4 mr-2" />
              View Map
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 px-4 pb-4">
          <Button
            variant={activeTab === 'analytics' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('analytics')}
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Analytics
          </Button>
          <Button
            variant={activeTab === 'heatmap' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('heatmap')}
          >
            <MapPin className="w-4 h-4 mr-2" />
            Heatmap
          </Button>
        </div>
      </div>

      {activeTab === 'analytics' ? (
        <div className="p-4 space-y-6">
          {/* Location Selector */}
          <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a location" />
            </SelectTrigger>
            <SelectContent>
              {locations.map(loc => (
                <SelectItem key={loc._id} value={loc._id}>
                  {loc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              {/* Stats Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-card rounded-2xl border border-border p-4"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                      <Users className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                  <p className="text-2xl font-display font-bold">{utilization?.totalSessions.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Total Sessions</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-card rounded-2xl border border-border p-4"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-available/20 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-available" />
                    </div>
                  </div>
                  <p className="text-2xl font-display font-bold">{utilization?.averageMinutesPerSession}</p>
                  <p className="text-sm text-muted-foreground">Avg. Duration (min)</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-card rounded-2xl border border-border p-4"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
                      <Car className="w-5 h-5 text-accent" />
                    </div>
                  </div>
                  <p className="text-2xl font-display font-bold">{selectedLocation?.availableSlots}</p>
                  <p className="text-sm text-muted-foreground">Available Slots</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="bg-card rounded-2xl border border-border p-4"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-limited/20 flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-limited" />
                    </div>
                  </div>
                  <p className="text-2xl font-display font-bold">
                    {selectedLocation ? Math.round((1 - selectedLocation.availableSlots / selectedLocation.totalSlots) * 100) : 0}%
                  </p>
                  <p className="text-sm text-muted-foreground">Occupancy Rate</p>
                </motion.div>
              </div>

              {/* Demand Chart */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-card rounded-2xl border border-border p-4"
              >
                <h3 className="font-display font-semibold mb-4">Demand by Hour</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={demandByHour}>
                      <defs>
                        <linearGradient id="colorSessions" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(217 91% 60%)" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(217 91% 60%)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 17%)" />
                      <XAxis 
                        dataKey="hour" 
                        stroke="hsl(215 20% 55%)"
                        tickFormatter={(hour) => `${hour}:00`}
                      />
                      <YAxis stroke="hsl(215 20% 55%)" />
                      <Tooltip 
                        contentStyle={{ 
                          background: 'hsl(222 47% 8%)', 
                          border: '1px solid hsl(217 33% 17%)',
                          borderRadius: '8px',
                        }}
                        labelFormatter={(hour) => `${hour}:00`}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="sessions" 
                        stroke="hsl(217 91% 60%)" 
                        fillOpacity={1}
                        fill="url(#colorSessions)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Location Summary */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="bg-card rounded-2xl border border-border p-4"
              >
                <h3 className="font-display font-semibold mb-4">All Locations</h3>
                <div className="space-y-3">
                  {locations.map((loc, i) => {
                    const occupancy = Math.round((1 - loc.availableSlots / loc.totalSlots) * 100);
                    return (
                      <div 
                        key={loc._id}
                        className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                          selectedLocationId === loc._id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                        }`}
                        onClick={() => setSelectedLocationId(loc._id)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium">{loc.name}</h4>
                            <p className="text-sm text-muted-foreground">{loc.address}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-semibold">{loc.availableSlots}/{loc.totalSlots}</p>
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 bg-secondary rounded-full overflow-hidden">
                                <div 
                                  className={`h-full rounded-full ${
                                    occupancy > 80 ? 'bg-full' : occupancy > 50 ? 'bg-limited' : 'bg-available'
                                  }`}
                                  style={{ width: `${occupancy}%` }}
                                />
                              </div>
                              <span className="text-xs text-muted-foreground">{occupancy}%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            </>
          )}
        </div>
      ) : (
        /* Heatmap View */
        <div className="h-[calc(100vh-140px)] relative">
          <div ref={mapContainer} className="absolute inset-0" />
          
          {/* Legend */}
          <div className="absolute bottom-6 left-4 bg-card/95 backdrop-blur-xl rounded-xl border border-border p-4">
            <h4 className="text-sm font-semibold mb-3">Demand Intensity</h4>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-3 rounded-full bg-gradient-to-r from-available via-limited to-full" />
            </div>
            <div className="flex justify-between mt-1 text-xs text-muted-foreground">
              <span>Low</span>
              <span>Medium</span>
              <span>High</span>
            </div>
          </div>
        </div>
      )}

      {/* Add Location Modal */}
      <AddLocationModal
        isOpen={isAddLocationOpen}
        onClose={() => setIsAddLocationOpen(false)}
        onSuccess={() => {
          fetchLocations();
          fetchHeatmapData();
        }}
      />
    </div>
  );
}
