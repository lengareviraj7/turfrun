import { create } from 'zustand';

export const useMapStore = create((set) => ({
  city: 'Mumbai',           // Default testing city
  zones: [],
  isFetchingZones: false,
  mapCenter: [19.0760, 72.8777], // [lat, lng] — Leaflet convention (Mumbai)
  userLocation: null,            // Current user GPS position
  
  setCity: (city) => set({ city }),
  setZones: (zones) => set({ zones }),
  setFetchingZones: (isFetching) => set({ isFetchingZones: isFetching }),
  setMapCenter: (coords) => set({ mapCenter: coords }),
  setUserLocation: (loc) => set({ userLocation: loc }),

  // Update a single zone (for live socket events)
  updateZone: (h3Index, updates) => set((state) => ({
    zones: state.zones.map(z => 
      z.h3_index === h3Index ? { ...z, ...updates } : z
    )
  })),

  // Add a new zone (for live socket capture events)
  addZone: (zone) => set((state) => ({
    zones: [...state.zones, zone]
  }))
}));
