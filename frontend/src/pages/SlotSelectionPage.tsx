import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Car, Bike, Zap, Check, Loader2, MapPin, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { parkingApi, Slot, ParkingLocation } from '@/lib/api';
import { useSocket } from '@/hooks/useSocket';
import { useToast } from '@/hooks/use-toast';

type SlotType = 'ALL' | 'CAR' | 'BIKE' | 'EV';

export default function SlotSelectionPage() {
  const { locationId } = useParams<{ locationId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const parkingLocation = location.state?.location as ParkingLocation | undefined;
  
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [filter, setFilter] = useState<SlotType>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);

  // Socket for real-time updates
  const handleSlotUpdate = (update: { slotId: string; status: string }) => {
    setSlots(prev =>
      prev.map(slot =>
        slot._id === update.slotId
          ? { ...slot, status: update.status as 'AVAILABLE' | 'OCCUPIED' }
          : slot
      )
    );
  };

  useSocket(locationId || null, handleSlotUpdate);

  useEffect(() => {
    if (locationId) {
      fetchSlots();
    }
  }, [locationId]);

  const fetchSlots = async () => {
    setIsLoading(true);
    try {
      const data = await parkingApi.getSlots(locationId!);
      setSlots(data);
    } catch (error) {
      // Mock data
      const mockSlots: Slot[] = [];
      const types: Array<'CAR' | 'BIKE' | 'EV'> = ['CAR', 'BIKE', 'EV'];
      
      for (let i = 1; i <= 24; i++) {
        const row = String.fromCharCode(65 + Math.floor((i - 1) / 6));
        const num = ((i - 1) % 6) + 1;
        mockSlots.push({
          _id: `slot-${i}`,
          slotNumber: `${row}${num}`,
          slotType: types[i % 3],
          status: Math.random() > 0.3 ? 'AVAILABLE' : 'OCCUPIED',
        });
      }
      setSlots(mockSlots);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredSlots = filter === 'ALL' 
    ? slots 
    : slots.filter(slot => slot.slotType === filter);

  const getSlotIcon = (type: string) => {
    switch (type) {
      case 'BIKE': return <Bike className="w-5 h-5" />;
      case 'EV': return <Zap className="w-5 h-5" />;
      default: return <Car className="w-5 h-5" />;
    }
  };

  const handleBookSlot = async () => {
    if (!selectedSlot) return;

    setIsBooking(true);
    try {
      await parkingApi.occupySlot(selectedSlot._id);
      toast({ title: 'Slot booked!', description: `You've booked slot ${selectedSlot.slotNumber}` });
      navigate('/session', { 
        state: { 
          slot: selectedSlot, 
          location: parkingLocation,
          startTime: new Date().toISOString()
        } 
      });
    } catch (error: any) {
      toast({ 
        title: 'Booking failed', 
        description: error.message || 'Please try again',
        variant: 'destructive' 
      });
      // Demo: Navigate anyway
      navigate('/session', { 
        state: { 
          slot: selectedSlot, 
          location: parkingLocation,
          startTime: new Date().toISOString()
        } 
      });
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-xl border-b border-border">
        <div className="flex items-center gap-4 px-4 py-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-display font-bold">{parkingLocation?.name || 'Select Slot'}</h1>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {parkingLocation?.address || 'Loading...'}
            </p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 px-4 pb-4 overflow-x-auto hide-scrollbar">
          {(['ALL', 'CAR', 'BIKE', 'EV'] as SlotType[]).map((type) => (
            <button
              key={type}
              onClick={() => setFilter(type)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm whitespace-nowrap transition-all ${
                filter === type
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
              }`}
            >
              {type !== 'ALL' && getSlotIcon(type)}
              {type === 'ALL' ? 'All Slots' : type}
            </button>
          ))}
        </div>
      </div>

      {/* Slots Grid */}
      <div className="p-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Legend */}
            <div className="flex items-center justify-center gap-6 mb-6">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-available" />
                <span className="text-sm text-muted-foreground">Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-full/50" />
                <span className="text-sm text-muted-foreground">Occupied</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-primary ring-2 ring-primary/50" />
                <span className="text-sm text-muted-foreground">Selected</span>
              </div>
            </div>

            {/* Entrance Indicator */}
            <div className="flex justify-center mb-6">
              <div className="px-6 py-2 bg-secondary rounded-lg text-sm text-muted-foreground flex items-center gap-2">
                <div className="w-8 h-1 bg-primary rounded-full" />
                Entrance
              </div>
            </div>

            {/* Grid */}
            <motion.div 
              className="grid grid-cols-6 gap-3"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: { staggerChildren: 0.02 }
                }
              }}
            >
              {filteredSlots.map((slot) => {
                const isAvailable = slot.status === 'AVAILABLE';
                const isSelected = selectedSlot?._id === slot._id;

                return (
                  <motion.button
                    key={slot._id}
                    variants={{
                      hidden: { opacity: 0, scale: 0.8 },
                      visible: { opacity: 1, scale: 1 }
                    }}
                    onClick={() => isAvailable && setSelectedSlot(slot)}
                    disabled={!isAvailable}
                    className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-1 transition-all duration-200 ${
                      isSelected
                        ? 'bg-primary text-primary-foreground ring-4 ring-primary/30 scale-105'
                        : isAvailable
                        ? 'bg-available/20 text-available hover:bg-available/30 hover:scale-102 border border-available/30'
                        : 'bg-full/10 text-full/50 cursor-not-allowed border border-full/20'
                    }`}
                  >
                    {isSelected ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      getSlotIcon(slot.slotType)
                    )}
                    <span className="text-xs font-semibold">{slot.slotNumber}</span>
                  </motion.button>
                );
              })}
            </motion.div>

            {filteredSlots.length === 0 && (
              <div className="text-center py-12">
                <Car className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No slots available for this filter</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Action Bar */}
      <AnimatePresence>
        {selectedSlot && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t border-border"
          >
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    {getSlotIcon(selectedSlot.slotType)}
                  </div>
                  <div>
                    <div className="font-semibold">Slot {selectedSlot.slotNumber}</div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      ₹{parkingLocation?.baseRate || 50}/hr
                    </div>
                  </div>
                </div>
              </div>
              <Button
                variant="premium"
                size="lg"
                onClick={handleBookSlot}
                disabled={isBooking}
              >
                {isBooking ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  'Book Now'
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
