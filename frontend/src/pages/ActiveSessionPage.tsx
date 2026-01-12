import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { Clock, MapPin, Car, Timer, AlertCircle, Square, Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { parkingApi, Slot, ParkingLocation } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function ActiveSessionPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const slot = location.state?.slot as Slot | undefined;
  const parkingLocation = location.state?.location as ParkingLocation | undefined;
  const startTimeStr = location.state?.startTime as string | undefined;
  
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isEnding, setIsEnding] = useState(false);
  const [showConfirmEnd, setShowConfirmEnd] = useState(false);

  const startTime = startTimeStr ? new Date(startTimeStr) : new Date();
  const baseRate = parkingLocation?.baseRate || 50;

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const elapsed = Math.floor((now.getTime() - startTime.getTime()) / 1000);
      setElapsedTime(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime]);

  const formatTime = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const calculateAmount = (): number => {
    const hours = Math.ceil(elapsedTime / 3600);
    return Math.max(hours, 1) * baseRate;
  };

  const handleEndSession = async () => {
    if (!slot) return;
    
    setIsEnding(true);
    try {
      const result = await parkingApi.freeSlot(slot._id);
      navigate('/bill', { 
        state: { 
          session: result.session || {
            id: 'demo-session',
            durationMinutes: Math.ceil(elapsedTime / 60),
            amount: calculateAmount(),
            startTime: startTime.toISOString(),
            endTime: new Date().toISOString(),
            status: 'COMPLETED'
          },
          slot,
          location: parkingLocation 
        } 
      });
    } catch (error) {
      // Demo: Navigate anyway
      navigate('/bill', { 
        state: { 
          session: {
            id: 'demo-session',
            durationMinutes: Math.ceil(elapsedTime / 60),
            amount: calculateAmount(),
            startTime: startTime.toISOString(),
            endTime: new Date().toISOString(),
            status: 'COMPLETED'
          },
          slot,
          location: parkingLocation 
        } 
      });
    } finally {
      setIsEnding(false);
    }
  };

  if (!slot || !parkingLocation) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-limited mx-auto mb-4" />
          <p className="text-muted-foreground">Session data not available</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/')}>
            Go to Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/5 blur-3xl"
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3]
          }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.div 
          className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-available/5 blur-3xl"
          animate={{ 
            scale: [1.2, 1, 1.2],
            opacity: [0.3, 0.5, 0.3]
          }}
          transition={{ duration: 10, repeat: Infinity }}
        />
      </div>

      <div className="relative z-10 px-6 py-12">
        {/* Status Badge */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-center mb-8"
        >
          <div className="flex items-center gap-2 px-4 py-2 bg-available/10 rounded-full border border-available/30">
            <div className="w-2 h-2 rounded-full bg-available animate-pulse" />
            <span className="text-sm font-medium text-available">Session Active</span>
          </div>
        </motion.div>

        {/* Timer */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center justify-center w-48 h-48 rounded-full bg-card border border-border shadow-lg mb-6">
            <div className="text-center">
              <Timer className="w-8 h-8 text-primary mx-auto mb-2" />
              <div className="text-4xl font-display font-bold text-foreground tabular-nums">
                {formatTime(elapsedTime)}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Duration</div>
            </div>
          </div>
          
          <div className="text-5xl font-display font-bold text-foreground mb-2">
            ₹{calculateAmount()}
          </div>
          <div className="text-muted-foreground">Current amount</div>
        </motion.div>

        {/* Session Details */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-2xl border border-border p-6 mb-6"
        >
          <h3 className="text-lg font-display font-bold mb-4">Parking Details</h3>
          
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <MapPin className="w-6 h-6 text-primary" />
              </div>
              <div>
                <div className="font-semibold">{parkingLocation.name}</div>
                <div className="text-sm text-muted-foreground">{parkingLocation.address}</div>
              </div>
            </div>

            <div className="h-px bg-border" />

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-available/10 flex items-center justify-center">
                <Car className="w-6 h-6 text-available" />
              </div>
              <div className="flex-1">
                <div className="font-semibold">Slot {slot.slotNumber}</div>
                <div className="text-sm text-muted-foreground">{slot.slotType} Parking</div>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Rate</div>
                <div className="font-semibold">₹{baseRate}/hr</div>
              </div>
            </div>

            <div className="h-px bg-border" />

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                <Clock className="w-6 h-6 text-accent" />
              </div>
              <div>
                <div className="font-semibold">Started at</div>
                <div className="text-sm text-muted-foreground">
                  {startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Navigate Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Button 
            variant="outline" 
            size="lg" 
            className="w-full mb-4"
            onClick={() => navigate('/navigate', { state: { location: parkingLocation, userLocation: { lat: 19.076, lng: 72.8777 } } })}
          >
            <Navigation className="w-5 h-5 mr-2" />
            Navigate to Parking
          </Button>
        </motion.div>

        {/* End Session Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Button 
            variant="destructive" 
            size="lg" 
            className="w-full"
            onClick={() => setShowConfirmEnd(true)}
          >
            <Square className="w-5 h-5 mr-2 fill-current" />
            End Session
          </Button>
        </motion.div>
      </div>

      {/* Confirm End Modal */}
      <AnimatePresence>
        {showConfirmEnd && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-background/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-card rounded-2xl border border-border p-6 shadow-xl"
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="w-8 h-8 text-destructive" />
                </div>
                <h3 className="text-xl font-display font-bold mb-2">End Session?</h3>
                <p className="text-muted-foreground">
                  Your current bill is ₹{calculateAmount()}. Are you sure you want to end this session?
                </p>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  className="flex-1"
                  onClick={() => setShowConfirmEnd(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="lg"
                  className="flex-1"
                  onClick={handleEndSession}
                  disabled={isEnding}
                >
                  {isEnding ? 'Ending...' : 'End Session'}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
