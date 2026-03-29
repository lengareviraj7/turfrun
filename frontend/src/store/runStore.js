import { create } from 'zustand';

export const useRunStore = create((set) => ({
  isTracking: false,
  runId: null,
  
  // Real-time metrics
  currentPath: [],     // Array of {lat, lng} locations during current run
  distanceKm: 0,
  zonesCapturedSession: 0,
  zonesStolenSession: 0,
  startTime: null,

  startRun: (runId) => set({
    isTracking: true,
    runId,
    currentPath: [],
    distanceKm: 0,
    zonesCapturedSession: 0,
    zonesStolenSession: 0,
    startTime: Date.now()
  }),

  endRun: () => set({
    isTracking: false,
    runId: null
  }),

  addRoutePoint: (point) => set((state) => ({
    currentPath: [...state.currentPath, point]
  })),

  updateMetrics: (distance, captures, steals) => set({
    distanceKm: distance,
    zonesCapturedSession: captures,
    zonesStolenSession: steals
  }),
}));
