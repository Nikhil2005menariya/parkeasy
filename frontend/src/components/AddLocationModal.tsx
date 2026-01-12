import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Building2, Car, Zap, DollarSign, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { parkingApi } from '@/lib/api';
import { MAPBOX_TOKEN } from '@/lib/constants';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface AddLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddLocationModal({ isOpen, onClose, onSuccess }: AddLocationModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    type: 'MALL' as 'MALL' | 'STREET' | 'OFFICE',
    totalSlots: '',
    evSlots: '',
    baseRate: '',
    latitude: null as number | null,
    longitude: null as number | null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const marker = useRef<mapboxgl.Marker | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!isOpen || !mapContainer.current) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [72.8777, 19.0760], // Mumbai default
      zoom: 11,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    // Click handler to place/move marker
    map.current.on('click', (e) => {
      const { lng, lat } = e.lngLat;
      
      setFormData(prev => ({
        ...prev,
        latitude: lat,
        longitude: lng,
      }));

      // Remove existing marker
      if (marker.current) {
        marker.current.remove();
      }

      // Create custom marker element
      const el = document.createElement('div');
      el.innerHTML = `
        <div style="
          width: 40px;
          height: 40px;
          background: linear-gradient(135deg, hsl(217 91% 60%), hsl(271 81% 56%));
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          border: 3px solid white;
        ">
          <svg style="transform: rotate(45deg); width: 18px; height: 18px; color: white;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
        </div>
      `;

      // Add draggable marker
      marker.current = new mapboxgl.Marker({
        element: el,
        draggable: true,
        anchor: 'bottom',
      })
        .setLngLat([lng, lat])
        .addTo(map.current!);

      // Update coordinates on drag
      marker.current.on('dragend', () => {
        const lngLat = marker.current!.getLngLat();
        setFormData(prev => ({
          ...prev,
          latitude: lngLat.lat,
          longitude: lngLat.lng,
        }));
      });
    });

    return () => {
      map.current?.remove();
      marker.current = null;
    };
  }, [isOpen]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.address.trim()) newErrors.address = 'Address is required';
    if (!formData.totalSlots || parseInt(formData.totalSlots) <= 0) {
      newErrors.totalSlots = 'Valid total slots required';
    }
    if (formData.evSlots && parseInt(formData.evSlots) > parseInt(formData.totalSlots)) {
      newErrors.evSlots = 'EV slots cannot exceed total slots';
    }
    if (!formData.baseRate || parseFloat(formData.baseRate) <= 0) {
      newErrors.baseRate = 'Valid base rate required';
    }
    if (!formData.latitude || !formData.longitude) {
      newErrors.location = 'Click on map to select location';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await parkingApi.createLocation({
        name: formData.name.trim(),
        type: formData.type,
        address: formData.address.trim(),
        latitude: formData.latitude!,
        longitude: formData.longitude!,
        totalSlots: parseInt(formData.totalSlots),
        baseRate: parseFloat(formData.baseRate),
        evSlots: formData.evSlots ? parseInt(formData.evSlots) : 0,
      });

      toast({
        title: 'Success!',
        description: 'Parking location added successfully',
      });

      // Reset form
      setFormData({
        name: '',
        address: '',
        type: 'MALL',
        totalSlots: '',
        evSlots: '',
        baseRate: '',
        latitude: null,
        longitude: null,
      });

      onSuccess();
      onClose();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add location',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      name: '',
      address: '',
      type: 'MALL',
      totalSlots: '',
      evSlots: '',
      baseRate: '',
      latitude: null,
      longitude: null,
    });
    setErrors({});
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={handleClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="relative w-full max-w-4xl max-h-[90vh] bg-card rounded-2xl border border-border shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-display font-bold">Add Parking Location</h2>
                  <p className="text-sm text-muted-foreground">Click on the map to pin location</p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="w-8 h-8 rounded-lg hover:bg-secondary flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col lg:flex-row max-h-[calc(90vh-80px)] overflow-hidden">
              {/* Map Section */}
              <div className="lg:w-1/2 h-64 lg:h-auto relative">
                <div ref={mapContainer} className="absolute inset-0" />
                
                {/* Map Instructions Overlay */}
                {!formData.latitude && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 pointer-events-none">
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-card/95 backdrop-blur-sm rounded-xl px-4 py-3 border border-border"
                    >
                      <p className="text-sm font-medium flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-primary" />
                        Click on map to select location
                      </p>
                    </motion.div>
                  </div>
                )}

                {/* Selected Coordinates */}
                {formData.latitude && formData.longitude && (
                  <div className="absolute bottom-4 left-4 bg-card/95 backdrop-blur-sm rounded-lg px-3 py-2 border border-border">
                    <p className="text-xs text-muted-foreground">Selected Location</p>
                    <p className="text-sm font-mono">
                      {formData.latitude.toFixed(6)}, {formData.longitude.toFixed(6)}
                    </p>
                  </div>
                )}
              </div>

              {/* Form Section */}
              <div className="lg:w-1/2 p-4 overflow-y-auto">
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Name */}
                  <div className="space-y-2">
                    <Label htmlFor="name" className="flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      Name *
                    </Label>
                    <Input
                      id="name"
                      placeholder="e.g. Phoenix Mall Parking"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className={errors.name ? 'border-destructive' : ''}
                    />
                    {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                  </div>

                  {/* Address */}
                  <div className="space-y-2">
                    <Label htmlFor="address" className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Address *
                    </Label>
                    <Input
                      id="address"
                      placeholder="e.g. Lower Parel, Mumbai"
                      value={formData.address}
                      onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                      className={errors.address ? 'border-destructive' : ''}
                    />
                    {errors.address && <p className="text-xs text-destructive">{errors.address}</p>}
                  </div>

                  {/* Type */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      Type *
                    </Label>
                    <Select
                      value={formData.type}
                      onValueChange={(value: 'MALL' | 'STREET' | 'OFFICE') => 
                        setFormData(prev => ({ ...prev, type: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MALL">Mall</SelectItem>
                        <SelectItem value="STREET">Street</SelectItem>
                        <SelectItem value="OFFICE">Office</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Slots Row */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="totalSlots" className="flex items-center gap-2">
                        <Car className="w-4 h-4" />
                        Total Slots *
                      </Label>
                      <Input
                        id="totalSlots"
                        type="number"
                        min="1"
                        placeholder="e.g. 200"
                        value={formData.totalSlots}
                        onChange={(e) => setFormData(prev => ({ ...prev, totalSlots: e.target.value }))}
                        className={errors.totalSlots ? 'border-destructive' : ''}
                      />
                      {errors.totalSlots && <p className="text-xs text-destructive">{errors.totalSlots}</p>}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="evSlots" className="flex items-center gap-2">
                        <Zap className="w-4 h-4" />
                        EV Slots
                      </Label>
                      <Input
                        id="evSlots"
                        type="number"
                        min="0"
                        placeholder="e.g. 20"
                        value={formData.evSlots}
                        onChange={(e) => setFormData(prev => ({ ...prev, evSlots: e.target.value }))}
                        className={errors.evSlots ? 'border-destructive' : ''}
                      />
                      {errors.evSlots && <p className="text-xs text-destructive">{errors.evSlots}</p>}
                    </div>
                  </div>

                  {/* Base Rate */}
                  <div className="space-y-2">
                    <Label htmlFor="baseRate" className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4" />
                      Base Rate (₹/hour) *
                    </Label>
                    <Input
                      id="baseRate"
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="e.g. 50"
                      value={formData.baseRate}
                      onChange={(e) => setFormData(prev => ({ ...prev, baseRate: e.target.value }))}
                      className={errors.baseRate ? 'border-destructive' : ''}
                    />
                    {errors.baseRate && <p className="text-xs text-destructive">{errors.baseRate}</p>}
                  </div>

                  {/* Location Error */}
                  {errors.location && (
                    <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                      <p className="text-sm text-destructive flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        {errors.location}
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={handleClose}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Adding...
                        </>
                      ) : (
                        <>
                          <MapPin className="w-4 h-4 mr-2" />
                          Add Location
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
