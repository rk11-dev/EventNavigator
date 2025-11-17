import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import { MapPin } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';
import { navigateToEvent } from '@/lib/navigation';

export interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  latitude: number;
  longitude: number;
  category: string;
}

interface MapContainerProps {
  events: Event[];
  selectedEventId: string | null;
  onEventSelect: (eventId: string) => void;
}

export default function MapContainer({ events, selectedEventId, onEventSelect }: MapContainerProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const [mapLoaded, setMapLoaded] = useState(false);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  useEffect(() => {
    if (!mapContainer.current) return;

    const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;
    
    if (!mapboxToken) {
      return;
    }

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center:  [77.09053, 28.496196],
      zoom: 16
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    map.current.on('load', () => {
      setMapLoaded(true);
      trackEvent('map_loaded', 'map', 'initial_load');
    });

    resizeObserverRef.current = new ResizeObserver(() => {
      if (map.current) {
        map.current.resize();
      }
    });

    if (mapContainer.current) {
      resizeObserverRef.current.observe(mapContainer.current);
    }

    return () => {
      markers.current.forEach(marker => marker.remove());
      markers.current.clear();
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
      }
      map.current?.remove();
    };
  }, []);

  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    markers.current.forEach(marker => marker.remove());
    markers.current.clear();

    events.forEach(event => {
      const el = document.createElement('div');
      el.className = 'custom-marker';
      el.style.width = '32px';
      el.style.height = '32px';
      el.style.cursor = 'pointer';
      
      const isSelected = event.id === selectedEventId;
      el.innerHTML = `
        <div style="
          background-color: ${isSelected ? 'hsl(217, 91%, 60%)' : 'hsl(0, 0%, 100%)'};
          color: ${isSelected ? 'hsl(0, 0%, 100%)' : 'hsl(217, 91%, 60%)'};
          border: 2px solid hsl(217, 91%, 60%);
          border-radius: 50%;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 14px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
          transition: all 0.2s;
        ">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
        </div>
      `;

      const marker = new mapboxgl.Marker(el)
        .setLngLat([event.longitude, event.latitude])
        .addTo(map.current!);

      const popupContent = document.createElement('div');
      popupContent.style.padding = '8px';
      popupContent.style.maxWidth = '200px';
      popupContent.innerHTML = `
        <h3 style="font-weight: 600; margin-bottom: 4px;">${event.title}</h3>
        <p style="font-size: 12px; color: #666; margin-bottom: 4px;">${event.date} at ${event.time}</p>
        <p style="font-size: 12px; color: #666; margin-bottom: 8px;">${event.location}</p>
      `;

      const directionsBtn = document.createElement('button');
      directionsBtn.textContent = '🧭 Get Directions';
      directionsBtn.style.cssText = `
        width: 100%;
        padding: 6px 12px;
        background-color: hsl(217, 91%, 60%);
        color: white;
        border: none;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
      `;
      
      directionsBtn.addEventListener('mouseover', () => {
        directionsBtn.style.backgroundColor = 'hsl(217, 91%, 50%)';
      });
      
      directionsBtn.addEventListener('mouseout', () => {
        directionsBtn.style.backgroundColor = 'hsl(217, 91%, 60%)';
      });

      directionsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        navigateToEvent({
          latitude: event.latitude,
          longitude: event.longitude,
          eventTitle: event.title
        });
      });

      popupContent.appendChild(directionsBtn);

      const popup = new mapboxgl.Popup({ offset: 25 }).setDOMContent(popupContent);

      marker.setPopup(popup);

      el.addEventListener('click', () => {
        onEventSelect(event.id);
        trackEvent('marker_clicked', 'map', event.title);
      });

      markers.current.set(event.id, marker);
    });

    if (events.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      events.forEach(event => {
        bounds.extend([event.longitude, event.latitude]);
      });
      map.current.fitBounds(bounds, { padding: 50, maxZoom: 14 });
    }
  }, [events, selectedEventId, mapLoaded, onEventSelect]);

  useEffect(() => {
    if (!map.current || !selectedEventId) return;

    const selectedEvent = events.find(e => e.id === selectedEventId);
    if (selectedEvent) {
      map.current.flyTo({
        center: [selectedEvent.longitude, selectedEvent.latitude],
        zoom: 15,
        duration: 1000
      });
      
      const marker = markers.current.get(selectedEventId);
      if (marker && marker.getPopup()) {
        marker.togglePopup();
      }
    }
  }, [selectedEventId, events]);

  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;

  if (!mapboxToken) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-muted">
        <div className="text-center p-6 max-w-md">
          <MapPin className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">Map Configuration Required</h3>
          <p className="text-sm text-muted-foreground">
            Add your Mapbox access token to the Secrets tab with the key VITE_MAPBOX_TOKEN to enable the interactive map.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={mapContainer} className="w-full h-full" data-testid="map-container" />
  );
}
