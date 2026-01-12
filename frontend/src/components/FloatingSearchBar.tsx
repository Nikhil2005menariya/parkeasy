import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, MapPin, Navigation, Loader2 } from 'lucide-react';
import { MAPBOX_TOKEN } from '@/lib/constants';

interface SearchBarProps {
  onSearch: (query: string) => void;
  onLocationSelect: (lat: number, lng: number, address: string) => void;
  isLoading?: boolean;
}

interface MapboxFeature {
  id: string;
  place_name: string;
  text: string;
  center: [number, number]; // [lng, lat]
  context?: Array<{ id: string; text: string }>;
}

interface MapboxGeocodingResponse {
  features: MapboxFeature[];
}

export default function FloatingSearchBar({ onSearch, onLocationSelect, isLoading }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<MapboxFeature[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Debounced geocoding search using Mapbox Geocoding API
  const searchPlaces = useCallback(async (searchQuery: string) => {
    if (searchQuery.length < 2) {
      setSuggestions([]);
      return;
    }

    setIsSearching(true);
    
    try {
      // Use Mapbox Geocoding API to convert place names to coordinates
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchQuery)}.json?access_token=${MAPBOX_TOKEN}&limit=5&country=in&types=poi,address,place,locality,neighborhood`
      );
      
      if (!response.ok) throw new Error('Geocoding failed');
      
      const data: MapboxGeocodingResponse = await response.json();
      setSuggestions(data.features || []);
    } catch (error) {
      console.error('Geocoding error:', error);
      setSuggestions([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Debounce search input
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (query.length >= 2) {
      debounceRef.current = setTimeout(() => {
        searchPlaces(query);
      }, 300);
    } else {
      setSuggestions([]);
    }

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query, searchPlaces]);

  const handleSelect = (feature: MapboxFeature) => {
    // Mapbox returns [lng, lat], we need to convert to lat, lng
    const [lng, lat] = feature.center;
    
    setQuery(feature.text);
    setSuggestions([]);
    setIsFocused(false);
    inputRef.current?.blur();
    
    // Call the parent handler with coordinates
    // This will trigger the backend API call for nearby parking
    onLocationSelect(lat, lng, feature.place_name);
    onSearch(feature.text);
  };

  const handleClear = () => {
    setQuery('');
    setSuggestions([]);
    inputRef.current?.focus();
  };

  const getSecondaryText = (feature: MapboxFeature): string => {
    // Extract location context (city, state, etc.)
    if (feature.context && feature.context.length > 0) {
      return feature.context.map(c => c.text).slice(0, 2).join(', ');
    }
    // Fallback to place_name without the main text
    const parts = feature.place_name.split(', ').slice(1);
    return parts.slice(0, 2).join(', ');
  };

  return (
    <div className="floating-search z-50">
      <div className="relative">
        <div className="flex items-center gap-3 p-2">
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            {isLoading || isSearching ? (
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
            ) : (
              <Search className="w-5 h-5 text-primary" />
            )}
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 200)}
            placeholder="Search any place, hotel, landmark..."
            className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground text-base"
          />
          {query && (
            <button
              onClick={handleClear}
              className="flex-shrink-0 w-8 h-8 rounded-lg hover:bg-secondary flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>

        {/* Suggestions Dropdown */}
        <AnimatePresence>
          {isFocused && (suggestions.length > 0 || query.length <= 1) && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full left-0 right-0 mt-2 bg-card rounded-2xl border border-border shadow-lg overflow-hidden"
            >
              {query.length <= 1 && (
                <div className="p-4 border-b border-border">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Navigation className="w-5 h-5" />
                    <span className="text-sm">Search any hotel, mall, or landmark to find nearby parking</span>
                  </div>
                </div>
              )}
              
              {isSearching && query.length > 1 && (
                <div className="p-4 flex items-center gap-3 text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-sm">Searching places...</span>
                </div>
              )}
              
              {suggestions.map((feature, index) => (
                <motion.button
                  key={feature.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => handleSelect(feature)}
                  className="w-full flex items-center gap-4 p-4 hover:bg-secondary/50 transition-colors text-left"
                >
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-foreground truncate">{feature.text}</div>
                    <div className="text-sm text-muted-foreground truncate">
                      {getSecondaryText(feature)}
                    </div>
                  </div>
                </motion.button>
              ))}

              {query.length > 1 && !isSearching && suggestions.length === 0 && (
                <div className="p-6 text-center text-muted-foreground">
                  <MapPin className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No places found</p>
                  <p className="text-xs mt-1">Try a different search term</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
