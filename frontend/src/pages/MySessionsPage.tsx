import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Car, Bike, Zap, MapPin, Clock, CreditCard, Navigation, XCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { sessionsApi, UserSession } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

export default function MySessionsPage() {
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    setIsLoading(true);
    try {
      const data = await sessionsApi.getMySessions();
      setSessions(data);
    } catch (error) {
      // Mock data for demo
      const mockSessions: UserSession[] = [
        {
          sessionId: '1',
          status: 'ACTIVE',
          startTime: new Date().toISOString(),
          endTime: null,
          durationMinutes: 45,
          amount: 0,
          location: { name: 'Phoenix Marketcity', address: 'Kurla West, Mumbai' },
          slot: { slotNumber: 'A1', slotType: 'CAR' },
        },
        {
          sessionId: '2',
          status: 'COMPLETED',
          startTime: new Date(Date.now() - 3600000 * 3).toISOString(),
          endTime: new Date(Date.now() - 3600000 * 2).toISOString(),
          durationMinutes: 60,
          amount: 80,
          location: { name: 'High Street Phoenix', address: 'Lower Parel, Mumbai' },
          slot: { slotNumber: 'B5', slotType: 'CAR' },
        },
        {
          sessionId: '3',
          status: 'COMPLETED',
          startTime: new Date(Date.now() - 86400000).toISOString(),
          endTime: new Date(Date.now() - 86400000 + 5400000).toISOString(),
          durationMinutes: 90,
          amount: 150,
          location: { name: 'BKC Complex', address: 'Bandra Kurla Complex, Mumbai' },
          slot: { slotNumber: 'EV-2', slotType: 'EV' },
        },
      ];
      setSessions(mockSessions);
    } finally {
      setIsLoading(false);
    }
  };

  const getSlotIcon = (type: string) => {
    switch (type) {
      case 'BIKE': return <Bike className="w-5 h-5" />;
      case 'EV': return <Zap className="w-5 h-5" />;
      default: return <Car className="w-5 h-5" />;
    }
  };

  const handleNavigate = (session: UserSession) => {
    // Navigate to parking location
    navigate('/navigate', { 
      state: { 
        location: { 
          name: session.location.name,
          address: session.location.address,
          geo: { coordinates: [72.8906, 19.0886] } // Would come from actual session data
        } 
      } 
    });
  };

  const handleEndSession = (sessionId: string) => {
    navigate('/session', { state: { slotId: sessionId } });
  };

  const handlePayNow = (sessionId: string, amount: number) => {
    navigate('/bill', { state: { sessionId, amount } });
  };

  const activeSessions = sessions.filter(s => s.status === 'ACTIVE');
  const completedSessions = sessions.filter(s => s.status === 'COMPLETED');

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-card/95 backdrop-blur-xl border-b border-border">
        <div className="flex items-center gap-4 px-4 py-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-display font-bold">My Sessions</h1>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : sessions.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20"
          >
            <Car className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-display font-semibold mb-2">No Sessions Yet</h3>
            <p className="text-muted-foreground mb-6">Start parking to see your sessions here</p>
            <Button variant="premium" onClick={() => navigate('/map')}>
              Find Parking
            </Button>
          </motion.div>
        ) : (
          <>
            {/* Active Sessions */}
            {activeSessions.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Active Sessions
                </h2>
                <div className="space-y-3">
                  <AnimatePresence>
                    {activeSessions.map((session, i) => (
                      <motion.div
                        key={session.sessionId}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-card rounded-2xl border border-available/30 p-4 relative overflow-hidden"
                      >
                        {/* Active Indicator */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-available to-accent" />
                        
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-available/20 flex items-center justify-center text-available">
                              {getSlotIcon(session.slot.slotType)}
                            </div>
                            <div>
                              <h3 className="font-display font-semibold">{session.location.name}</h3>
                              <p className="text-sm text-muted-foreground">{session.location.address}</p>
                            </div>
                          </div>
                          <Badge className="bg-available/20 text-available border-0">
                            Active
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <MapPin className="w-4 h-4" />
                            <span>Slot {session.slot.slotNumber}</span>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock className="w-4 h-4" />
                            <span>Started {format(new Date(session.startTime), 'HH:mm')}</span>
                          </div>
                        </div>

                        <div className="flex gap-3">
                          <Button 
                            variant="outline" 
                            className="flex-1"
                            onClick={() => handleNavigate(session)}
                          >
                            <Navigation className="w-4 h-4 mr-2" />
                            Navigate
                          </Button>
                          <Button 
                            variant="destructive" 
                            className="flex-1"
                            onClick={() => handleEndSession(session.sessionId)}
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            End Session
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </section>
            )}

            {/* Completed Sessions */}
            {completedSessions.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Past Sessions
                </h2>
                <div className="space-y-3">
                  <AnimatePresence>
                    {completedSessions.map((session, i) => (
                      <motion.div
                        key={session.sessionId}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-card rounded-2xl border border-border p-4"
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
                              {getSlotIcon(session.slot.slotType)}
                            </div>
                            <div>
                              <h3 className="font-display font-semibold">{session.location.name}</h3>
                              <p className="text-sm text-muted-foreground">{session.location.address}</p>
                            </div>
                          </div>
                          <Badge variant="secondary" className="flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Completed
                          </Badge>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Slot</p>
                            <p className="font-medium">{session.slot.slotNumber}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Duration</p>
                            <p className="font-medium">{session.durationMinutes} min</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Amount</p>
                            <p className="font-medium text-primary">₹{session.amount}</p>
                          </div>
                        </div>

                        <div className="text-xs text-muted-foreground">
                          {format(new Date(session.startTime), 'dd MMM yyyy, HH:mm')} - {session.endTime && format(new Date(session.endTime), 'HH:mm')}
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
