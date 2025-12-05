import { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import mapboxgl from 'mapbox-gl';
import { MapPin, RotateCcw } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';
import { navigateToEvent } from '@/lib/navigation';
import { Button } from '@/components/ui/button';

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

export interface MapContainerRef {
  showRoute: (latitude: number, longitude: number, title: string) => void;
  clearRoute: () => void;
}

const MapContainer = forwardRef<MapContainerRef, MapContainerProps>(({ events, selectedEventId, onEventSelect }, ref) => {
  const userLocationMarker = useRef<mapboxgl.Marker | null>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const [mapLoaded, setMapLoaded] = useState(false);
  const [routeVisible, setRouteVisible] = useState(false);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  const clearRoute = () => {
    if (map.current?.getSource('route')) {
      map.current.removeLayer('route');
      map.current.removeSource('route');
      setRouteVisible(false);
    }
    // Clear the selected event (remove pin highlight)
    onEventSelect('');
  };

  const showRouteOnMap = (latitude: number, longitude: number, title: string) => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude: userLat, longitude: userLng } = position.coords;
          if (map.current) {
            const routeUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${userLng},${userLat};${longitude},${latitude}?geometries=geojson&access_token=${mapboxgl.accessToken}`;
            
            fetch(routeUrl)
              .then(response => response.json())
              .then(data => {
                if (data.routes && data.routes.length > 0) {
                  const route = data.routes[0].geometry;
                  
                  // Remove existing route if any
                  clearRoute();
                  
                  // Add route to map
                  map.current?.addSource('route', {
                    type: 'geojson',
                    data: {
                      type: 'Feature',
                      properties: {},
                      geometry: route
                    }
                  });
                  
                  map.current?.addLayer({
                    id: 'route',
                    type: 'line',
                    source: 'route',
                    layout: {
                      'line-join': 'round',
                      'line-cap': 'round'
                    },
                    paint: {
                      'line-color': '#3b82f6',
                      'line-width': 4,
                      'line-opacity': 0.8
                    }
                  });
                  
                  // Fit map to show route
                  const coordinates = route.coordinates;
                  const bounds = coordinates.reduce((bounds: mapboxgl.LngLatBounds, coord: [number, number]) => {
                    return bounds.extend(coord as [number, number]);
                  }, new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]));
                  
                  map.current?.fitBounds(bounds, { padding: 50 });
                  setRouteVisible(true);
                  trackEvent('route_shown_from_list', 'map', title);
                }
              })
              .catch(error => {
                console.error('Error fetching route:', error);
              });
          }
        },
        (error) => {
          console.warn('Could not get user location:', error.message);
          alert('Please enable location access to show the route.');
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  useImperativeHandle(ref, () => ({
    showRoute: showRouteOnMap,
    clearRoute
  }));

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

        // Get and show user's current location
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              const { latitude, longitude } = position.coords;
              const el = document.createElement('div');
              el.style.width = '24px';
              el.style.height = '24px';
              el.style.background = 'radial-gradient(circle at 8px 8px, #2563eb 0%, #60a5fa 80%)';
              el.style.borderRadius = '50%';
              el.style.border = '2px solid #2563eb';
              el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.2)';
              el.title = 'Your Location';
              userLocationMarker.current = new mapboxgl.Marker(el)
                .setLngLat([longitude, latitude])
                .addTo(map.current!);
            },
            (error) => {
              console.warn('Could not get user location:', error.message);
            },
            { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
          );
        }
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
      if (userLocationMarker.current) {
        userLocationMarker.current.remove();
        userLocationMarker.current = null;
      }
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

      // Show route on current map button
      const showRouteBtn = document.createElement('button');
      showRouteBtn.textContent = '🗺️ Show Route';
      showRouteBtn.style.cssText = `
        width: 100%;
        padding: 6px 12px;
        background-color: hsl(142, 76%, 36%);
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
        margin-bottom: 6px;
      `;
      
      showRouteBtn.addEventListener('mouseover', () => {
        showRouteBtn.style.backgroundColor = 'hsl(142, 76%, 30%)';
      });
      
      showRouteBtn.addEventListener('mouseout', () => {
        showRouteBtn.style.backgroundColor = 'hsl(142, 76%, 36%)';
      });

      showRouteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              const { latitude: userLat, longitude: userLng } = position.coords;
              // Add route layer on the map
              if (map.current) {
                const routeUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${userLng},${userLat};${event.longitude},${event.latitude}?geometries=geojson&access_token=${mapboxgl.accessToken}`;
                
                fetch(routeUrl)
                  .then(response => response.json())
                  .then(data => {
                    if (data.routes && data.routes.length > 0) {
                      const route = data.routes[0].geometry;
                      
                      // Remove existing route if any
                      if (map.current?.getSource('route')) {
                        map.current.removeLayer('route');
                        map.current.removeSource('route');
                      }
                      
                      // Add route to map
                      map.current?.addSource('route', {
                        type: 'geojson',
                        data: {
                          type: 'Feature',
                          properties: {},
                          geometry: route
                        }
                      });
                      
                      map.current?.addLayer({
                        id: 'route',
                        type: 'line',
                        source: 'route',
                        layout: {
                          'line-join': 'round',
                          'line-cap': 'round'
                        },
                        paint: {
                          'line-color': '#3b82f6',
                          'line-width': 4,
                          'line-opacity': 0.8
                        }
                      });
                      
                      // Fit map to show route
                      const coordinates = route.coordinates;
                      const bounds = coordinates.reduce((bounds: mapboxgl.LngLatBounds, coord: [number, number]) => {
                        return bounds.extend(coord as [number, number]);
                      }, new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]));
                      
                      map.current?.fitBounds(bounds, { padding: 50 });
                      trackEvent('route_shown_on_map', 'map', event.title);
                      setRouteVisible(true);
                      
                      // Close the popup after route is loaded
                      const activeMarker = markers.current.get(event.id);
                      if (activeMarker && activeMarker.getPopup()?.isOpen()) {
                        activeMarker.togglePopup();
                      }
                    }
                  })
                  .catch(error => {
                    console.error('Error fetching route:', error);
                  });
              }
            },
            (error) => {
              console.warn('Could not get user location:', error.message);
              alert('Please enable location access to show the route.');
            },
            { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
          );
        } else {
          alert('Geolocation is not supported by your browser.');
        }
      });

      // Open in Google Maps button
      const directionsBtn = document.createElement('button');
      directionsBtn.textContent = '🧭 Open in Google Maps';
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

      popupContent.appendChild(showRouteBtn);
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
    <div className="relative w-full h-full">
      <div ref={mapContainer} className="w-full h-full" data-testid="map-container" />
      {routeVisible && (
        <Button
          onClick={clearRoute}
          variant="secondary"
          size="icon"
          className="clear-route-btn shadow-lg"
          title="Clear Route"
          style={{ zIndex: 99 }}
        >
          <RotateCcw className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
});

MapContainer.displayName = 'MapContainer';

export default MapContainer;
