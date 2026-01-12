import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Car, MapPin, Navigation, CreditCard, ArrowRight, Zap, Shield, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MAPBOX_TOKEN } from '@/lib/constants';

export default function LandingPage() {
  const navigate = useNavigate();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);

  useEffect(() => {
    if (!mapContainer.current) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [72.8777, 19.0760],
      zoom: 12,
      pitch: 60,
      bearing: -20,
      interactive: false,
    });

    // Slow rotation animation
    const rotateCamera = () => {
      if (!map.current) return;
      map.current.rotateTo((map.current.getBearing() + 0.02) % 360, { duration: 0 });
      requestAnimationFrame(rotateCamera);
    };
    
    map.current.on('load', rotateCamera);

    return () => {
      map.current?.remove();
    };
  }, []);

  const features = [
    { icon: MapPin, title: 'Real-Time Availability', desc: 'See live parking spots on interactive maps' },
    { icon: Navigation, title: 'Smart Navigation', desc: 'Turn-by-turn directions to your parking spot' },
    { icon: CreditCard, title: 'Seamless Payments', desc: 'Pay securely with one tap' },
    { icon: Zap, title: 'EV Charging', desc: 'Find charging stations for your electric vehicle' },
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Animated Map Background */}
      <div ref={mapContainer} className="absolute inset-0 opacity-40" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/60 to-background" />

      {/* Hero Section */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <motion.header 
          className="flex items-center justify-between px-6 py-4 lg:px-12"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-glow">
              <Car className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-2xl font-display font-bold text-foreground">ParkSmart</span>
          </div>
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/login')}
              className="hidden sm:flex"
            >
              Login
            </Button>
            <Button 
              variant="premium"
              onClick={() => navigate('/signup')}
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </motion.header>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-6xl w-full">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Left - Text */}
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              >
                <motion.div
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 }}
                >
                  <Zap className="w-4 h-4" />
                  Smart Parking Made Simple
                </motion.div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold leading-tight mb-6">
                  Find Smart Parking{' '}
                  <span className="text-gradient">Near You</span>
                </h1>
                
                <p className="text-lg sm:text-xl text-muted-foreground max-w-lg mb-8">
                  Real-time parking availability, navigation, and billing. 
                  Your seamless parking experience starts here.
                </p>

                <div className="flex flex-col sm:flex-row gap-4">
                  <Button 
                    variant="premium" 
                    size="lg"
                    onClick={() => navigate('/login')}
                    className="text-lg px-8"
                  >
                    Login
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="lg"
                    onClick={() => navigate('/signup')}
                    className="text-lg px-8"
                  >
                    Sign Up
                  </Button>
                </div>

                {/* Trust Badges */}
                <motion.div 
                  className="flex items-center gap-6 mt-10 text-muted-foreground text-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.8 }}
                >
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-available" />
                    <span>Secure Payments</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-available" />
                    <span>24/7 Support</span>
                  </div>
                </motion.div>
              </motion.div>

              {/* Right - Features Cards */}
              <motion.div
                className="grid grid-cols-2 gap-4"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
              >
                {features.map((feature, i) => (
                  <motion.div
                    key={feature.title}
                    className="p-6 rounded-2xl bg-card/80 backdrop-blur-xl border border-border hover:border-primary/50 transition-all duration-300 group"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 + i * 0.1 }}
                    whileHover={{ scale: 1.02, y: -4 }}
                  >
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="font-display font-semibold text-foreground mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {feature.desc}
                    </p>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>
        </div>

        {/* Bottom Stats */}
        <motion.div 
          className="relative z-10 border-t border-border/50 bg-card/50 backdrop-blur-xl py-8 px-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
        >
          <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { value: '10K+', label: 'Parking Spots' },
              { value: '50K+', label: 'Happy Users' },
              { value: '100+', label: 'Locations' },
              { value: '4.9', label: 'App Rating' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl font-display font-bold text-gradient">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
