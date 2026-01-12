import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Menu, User, LogOut, Car, MapPin, History, LayoutDashboard } from 'lucide-react';
import ParkingMap from '@/components/ParkingMap';
import FloatingSearchBar from '@/components/FloatingSearchBar';
import ParkingDetailsSheet from '@/components/ParkingDetailsSheet';
import { useAuth } from '@/contexts/AuthContext';
import { parkingApi, ParkingLocation, analyticsApi, HeatmapPoint } from '@/lib/api';
import { useSocket } from '@/hooks/useSocket';
import { useToast } from '@/hooks/use-toast';
import { MAPBOX_TOKEN } from '@/lib/constants';

export default function MapPage() {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [parkingLocations, setParkingLocations] = useState<ParkingLocation[]>([]);
  const [heatmapData, setHeatmapData] = useState<HeatmapPoint[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<ParkingLocation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const { isAuthenticated, userRole, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Socket connection for real-time updates
  const handleSlotUpdate = useCallback((update: { slotId: string; status: string; availableSlots: number }) => {
    setParkingLocations(prev => 
      prev.map(loc => 
        loc._id === selectedLocation?._id 
          ? { ...loc, availableSlots: update.availableSlots }
          : loc
      )
    );
    
    if (selectedLocation) {
      setSelectedLocation(prev => prev ? { ...prev, availableSlots: update.availableSlots } : null);
    }
  }, [selectedLocation]);

  useSocket(selectedLocation?._id || null, handleSlotUpdate);

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          // Default to Mumbai
          setUserLocation({ lat: 19.0760, lng: 72.8777 });
        }
      );
    }
  }, []);

  // Fetch nearby parking and heatmap data when user location changes
  useEffect(() => {
    if (userLocation) {
      fetchNearbyParking(userLocation.lat, userLocation.lng);
      fetchHeatmapData();
    }
  }, [userLocation]);

  const fetchHeatmapData = async () => {
    try {
      const data = await analyticsApi.getHeatmap();
      setHeatmapData(data);
    } catch (error) {
      // Mock heatmap data
      const mockHeatmap: HeatmapPoint[] = [
        { lat: 19.0886, lng: 72.8906, intensity: 0.8, name: 'Phoenix Marketcity' },
        { lat: 19.0022, lng: 72.8258, intensity: 0.45, name: 'High Street Phoenix' },
        { lat: 19.0607, lng: 72.8654, intensity: 0.95, name: 'BKC Complex' },
        { lat: 19.1870, lng: 72.8376, intensity: 0.25, name: 'Inorbit Mall' },
      ];
      setHeatmapData(mockHeatmap);
    }
  };

  const fetchNearbyParking = async (lat: number, lng: number) => {
    setIsLoading(true);
    try {
      const locations = await parkingApi.getNearby(lat, lng);
      setParkingLocations(locations);
    } catch (error) {
      // Use mock data if API fails
      const mockLocations: ParkingLocation[] = [
        {
          _id: '1',
          name: 'Phoenix Marketcity',
          type: 'MALL',
          address: 'Kurla West, Mumbai',
          geo: { coordinates: [72.8906, 19.0886] },
          totalSlots: 500,
          availableSlots: 234,
          baseRate: 60,
          evSlots: 25,
        },
        {
          _id: '2',
          name: 'High Street Phoenix',
          type: 'MALL',
          address: 'Lower Parel, Mumbai',
          geo: { coordinates: [72.8258, 19.0022] },
          totalSlots: 400,
          availableSlots: 89,
          baseRate: 80,
          evSlots: 30,
        },
        {
          _id: '3',
          name: 'BKC Complex',
          type: 'COMMERCIAL',
          address: 'Bandra Kurla Complex, Mumbai',
          geo: { coordinates: [72.8654, 19.0607] },
          totalSlots: 300,
          availableSlots: 12,
          baseRate: 100,
          evSlots: 15,
        },
        {
          _id: '4',
          name: 'Inorbit Mall',
          type: 'MALL',
          address: 'Malad West, Mumbai',
          geo: { coordinates: [72.8376, 19.1870] },
          totalSlots: 450,
          availableSlots: 321,
          baseRate: 50,
          evSlots: 20,
        },
      ];
      setParkingLocations(mockLocations);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (query: string) => {
    console.log('Searching:', query);
  };

  const handleLocationSelect = (lat: number, lng: number, address: string) => {
    setUserLocation({ lat, lng });
    toast({ title: 'Location updated', description: address });
  };

  const handleViewSlots = () => {
    if (selectedLocation) {
      navigate(`/slots/${selectedLocation._id}`, { state: { location: selectedLocation } });
    }
  };

  const handleNavigate = () => {
    if (selectedLocation) {
      navigate('/navigate', { state: { location: selectedLocation, userLocation } });
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-background relative">
      {/* Map with Heatmap */}
      <ParkingMap
        parkingLocations={parkingLocations}
        userLocation={userLocation}
        selectedLocation={selectedLocation}
        onSelectLocation={setSelectedLocation}
        mapboxToken={MAPBOX_TOKEN}
        heatmapData={heatmapData}
      />

      {/* Floating Search Bar */}
      <FloatingSearchBar
        onSearch={handleSearch}
        onLocationSelect={handleLocationSelect}
        isLoading={isLoading}
      />

      {/* Menu Button */}
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="absolute top-4 right-4 z-50 w-12 h-12 rounded-xl bg-card/95 backdrop-blur-xl border border-border flex items-center justify-center shadow-lg hover:bg-card transition-colors"
      >
        <Menu className="w-5 h-5 text-foreground" />
      </button>

      {/* Menu Dropdown */}
      <AnimatePresence>
        {showMenu && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="absolute top-20 right-4 z-50 w-56 bg-card rounded-2xl border border-border shadow-xl overflow-hidden"
          >
            {isAuthenticated ? (
              <>
                <button
                  onClick={() => { navigate('/my-sessions'); setShowMenu(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary transition-colors"
                >
                  <History className="w-5 h-5 text-muted-foreground" />
                  <span>My Sessions</span>
                </button>
                {userRole === 'ADMIN' && (
                  <button
                    onClick={() => { navigate('/admin/dashboard'); setShowMenu(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary transition-colors"
                  >
                    <LayoutDashboard className="w-5 h-5 text-muted-foreground" />
                    <span>Admin Dashboard</span>
                  </button>
                )}
                <div className="h-px bg-border" />
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary transition-colors text-full"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => { navigate('/login'); setShowMenu(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary transition-colors"
                >
                  <User className="w-5 h-5 text-muted-foreground" />
                  <span>Login</span>
                </button>
                <button
                  onClick={() => { navigate('/signup'); setShowMenu(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary transition-colors"
                >
                  <MapPin className="w-5 h-5 text-muted-foreground" />
                  <span>Sign Up</span>
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Parking Details Sheet */}
      {selectedLocation && (
        <ParkingDetailsSheet
          location={selectedLocation}
          onClose={() => setSelectedLocation(null)}
          onViewSlots={handleViewSlots}
          onNavigate={handleNavigate}
        />
      )}

      {/* Bottom Gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-overlay pointer-events-none" />
    </div>
  );
}
