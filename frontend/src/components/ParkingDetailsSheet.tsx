import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Clock, Zap, Car, ChevronRight, X, Navigation, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ParkingLocation } from '@/lib/api';

interface ParkingDetailsSheetProps {
  location: ParkingLocation | null;
  onClose: () => void;
  onViewSlots: () => void;
  onNavigate: () => void;
}

export default function ParkingDetailsSheet({ 
  location, 
  onClose, 
  onViewSlots,
  onNavigate 
}: ParkingDetailsSheetProps) {
  if (!location) return null;

  const availabilityRatio = location.availableSlots / location.totalSlots;
  const availabilityStatus = availabilityRatio > 0.5 ? 'High' : availabilityRatio > 0.2 ? 'Limited' : 'Low';
  const availabilityColor = availabilityRatio > 0.5 ? 'text-available' : availabilityRatio > 0.2 ? 'text-limited' : 'text-full';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed bottom-0 left-0 right-0 z-50"
      >
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 -top-[100vh] bg-background/50 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Sheet Content */}
        <div className="relative bg-card rounded-t-3xl border-t border-border shadow-2xl">
          {/* Handle */}
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-12 h-1.5 bg-border rounded-full" />
          </div>

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>

          <div className="px-6 pb-8">
            {/* Header */}
            <div className="flex items-start gap-4 mb-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                <MapPin className="w-8 h-8 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-display font-bold text-foreground mb-1">{location.name}</h3>
                <p className="text-muted-foreground text-sm">{location.address}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="px-2 py-1 rounded-lg bg-secondary text-xs font-medium text-muted-foreground">
                    {location.type}
                  </span>
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-limited fill-limited" />
                    <span className="text-sm font-medium">4.5</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              <div className="bg-secondary/50 rounded-2xl p-4 text-center">
                <div className="flex items-center justify-center gap-1 mb-2">
                  <Car className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="text-2xl font-bold text-foreground">{location.availableSlots}</div>
                <div className="text-xs text-muted-foreground">Available</div>
              </div>
              <div className="bg-secondary/50 rounded-2xl p-4 text-center">
                <div className="flex items-center justify-center gap-1 mb-2">
                  <Clock className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="text-2xl font-bold text-foreground">₹{location.baseRate}</div>
                <div className="text-xs text-muted-foreground">Per Hour</div>
              </div>
              <div className="bg-secondary/50 rounded-2xl p-4 text-center">
                <div className="flex items-center justify-center gap-1 mb-2">
                  <Zap className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="text-2xl font-bold text-foreground">{location.evSlots}</div>
                <div className="text-xs text-muted-foreground">EV Slots</div>
              </div>
            </div>

            {/* Availability Bar */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Availability</span>
                <span className={`text-sm font-semibold ${availabilityColor}`}>{availabilityStatus}</span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${availabilityRatio * 100}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={`h-full rounded-full ${
                    availabilityRatio > 0.5 ? 'bg-available' : 
                    availabilityRatio > 0.2 ? 'bg-limited' : 'bg-full'
                  }`}
                />
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {location.availableSlots} of {location.totalSlots} slots available
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                variant="outline"
                size="lg"
                className="flex-1"
                onClick={onNavigate}
              >
                <Navigation className="w-5 h-5 mr-2" />
                Navigate
              </Button>
              <Button
                variant="premium"
                size="lg"
                className="flex-1"
                onClick={onViewSlots}
              >
                View Slots
                <ChevronRight className="w-5 h-5 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
