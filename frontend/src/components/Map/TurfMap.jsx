import React, { useEffect, useRef, useMemo } from 'react';
import L from 'leaflet';
import * as h3 from 'h3-js';
import { useMapStore } from '../../store/mapStore';
import { useRunStore } from '../../store/runStore';
import '../../styles/leaflet-overrides.css';

// CartoDB Dark Matter — free dark tiles, no API key needed
const DARK_TILE_URL = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
const DARK_TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>';

export const TurfMap = () => {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);
  const zonesLayerRef = useRef(null);
  const runPathRef = useRef(null);
  const userMarkerRef = useRef(null);

  const { zones, mapCenter, userLocation } = useMapStore();
  const { currentPath, isTracking } = useRunStore();

  // Initialize map once
  useEffect(() => {
    if (mapRef.current) return;

    mapRef.current = L.map(mapContainer.current, {
      center: mapCenter,
      zoom: 15,
      zoomControl: true,
      attributionControl: true,
      preferCanvas: true, // Better perf for many polygons
    });

    // Dark tile layer
    L.tileLayer(DARK_TILE_URL, {
      attribution: DARK_TILE_ATTRIBUTION,
      maxZoom: 19,
      subdomains: 'abcd',
    }).addTo(mapRef.current);

    // Zones layer group
    zonesLayerRef.current = L.layerGroup().addTo(mapRef.current);

    // Run path polyline
    runPathRef.current = L.polyline([], {
      color: '#FFa29d',
      weight: 5,
      opacity: 0.85,
      lineCap: 'round',
      lineJoin: 'round',
      dashArray: null,
      className: 'run-trail'
    }).addTo(mapRef.current);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update zones layer when zones change
  useEffect(() => {
    if (!mapRef.current || !zonesLayerRef.current) return;

    zonesLayerRef.current.clearLayers();

    zones.forEach(zone => {
      try {
        const boundary = h3.cellToBoundary(zone.h3_index);
        const color = zone.color_hex || '#ff473d';

        const polygon = L.polygon(boundary, {
          color: color,
          weight: 2.5,
          opacity: 1,
          fillColor: color,
          fillOpacity: 0.15, // Base opacity before hover
          className: 'hex-zone',
        });

        // Popup with zone info
        const isSponsored = zone.is_sponsored;
        const popupContent = `
          <div style="text-align:center;">
            <div style="font-weight:800; font-style:italic; font-size:14px; margin-bottom:4px; color:${color};">
              ${isSponsored ? '⭐ ' : ''}${zone.owner_name || 'Unclaimed'}
            </div>
            ${isSponsored ? `<div style="font-size:11px; color:#ff8a00;">Sponsored by ${zone.sponsor_name}</div>` : ''}
            ${zone.captured_at ? `<div style="font-size:10px; color:rgba(255,255,255,0.4); margin-top:4px;">Captured ${new Date(zone.captured_at).toLocaleDateString('en-IN')}</div>` : ''}
          </div>
        `;
        polygon.bindPopup(popupContent, { closeButton: false, className: 'zone-popup' });

        zonesLayerRef.current.addLayer(polygon);
      } catch (err) {
        // Skip invalid h3 indices silently
      }
    });
  }, [zones]);

  // Update live run path
  useEffect(() => {
    if (!mapRef.current || !runPathRef.current) return;

    if (isTracking && currentPath.length >= 2) {
      const latLngs = currentPath.map(p => [p.lat, p.lng]);
      runPathRef.current.setLatLngs(latLngs);

      // Pan camera to follow latest point smoothly
      const lastPoint = latLngs[latLngs.length - 1];
      mapRef.current.panTo(lastPoint, { animate: true, duration: 1 });
    } else if (!isTracking) {
      runPathRef.current.setLatLngs([]);
    }
  }, [currentPath, isTracking]);

  // Update user location marker
  useEffect(() => {
    if (!mapRef.current) return;

    const loc = userLocation || (currentPath.length > 0 ? currentPath[currentPath.length - 1] : null);
    if (!loc) return;

    if (!userMarkerRef.current) {
      // Create custom pulsing HTML marker
      const pulseIcon = L.divIcon({
        className: '',
        html: '<div class="user-marker-pulse"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      userMarkerRef.current = L.marker([loc.lat, loc.lng], {
        icon: pulseIcon,
        zIndexOffset: 1000,
      }).addTo(mapRef.current);
    } else {
      userMarkerRef.current.setLatLng([loc.lat, loc.lng]);
    }
  }, [userLocation, currentPath]);

  return (
    <div 
      ref={mapContainer} 
      className="w-full h-full"
      style={{ background: '#0a0a0a' }}  
    />
  );
};
