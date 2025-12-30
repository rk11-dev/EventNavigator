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
      center:  [73.806198, 18.546185],
      zoom: 18
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    map.current.on('load', () => {
      setMapLoaded(true);
      trackEvent('map_loaded', 'map', 'initial_load');

      // Add heatmap layer for events
      const heatmapData = {
        type: 'FeatureCollection' as const,
        features: events.map(event => ({
          type: 'Feature' as const,
          properties: {
            title: event.title,
            category: event.category,
            weight: (event as any).heatmapWeight || 1,
            radius: (event as any).heatmapRadius || 40
          },
          geometry: {
            type: 'Point' as const,
            coordinates: [event.longitude, event.latitude]
          }
        }))
      };

      if (map.current) {
        map.current.addSource('event-heatmap', {
          type: 'geojson',
          data: heatmapData
        });

        map.current.addLayer({
          id: 'event-heatmap-layer',
          type: 'heatmap',
          source: 'event-heatmap',
          maxzoom: 22,  // Extended to maximum zoom level
          paint: {
            // Use individual weight for each event
            'heatmap-weight': ['get', 'weight'],
            // Increase the heatmap color weight weight by zoom level
            'heatmap-intensity': [
              'interpolate',
              ['linear'],
              ['zoom'],
              0, 1,
              22, 6
            ],
            // Color ramp for heatmap - blue theme matching your app
            'heatmap-color': [
              'interpolate',
              ['linear'],
              ['heatmap-density'],
              0, 'rgba(37, 99, 235, 0)',
              0.2, 'rgba(59, 130, 246, 0.4)',
              0.4, 'rgba(96, 165, 250, 0.6)',
              0.6, 'rgba(147, 197, 253, 0.7)',
              0.8, 'rgba(191, 219, 254, 0.8)',
              1, 'rgba(37, 99, 235, 0.9)'
            ],
            // Use individual radius for each event
            'heatmap-radius': [
              'interpolate',
              ['linear'],
              ['zoom'],
              0, ['*', ['get', 'radius'], 0.2],
              12, ['*', ['get', 'radius'], 0.4],
              16, ['get', 'radius'],
              22, ['*', ['get', 'radius'], 2]
            ],
            // Maintain visibility at all zoom levels
            'heatmap-opacity': 0.7
          }
        });
      }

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
      const markerType = (event as any).markerType;
      
      let markerHTML = '';
      
      if (markerType === 'gate') {
        // Gate marker with arch/pillars icon for university entrance
        markerHTML = `
          <div style="
            background-color: ${isSelected ? 'hsl(142, 76%, 36%)' : 'hsl(0, 0%, 100%)'};
            color: ${isSelected ? 'hsl(0, 0%, 100%)' : 'hsl(142, 76%, 36%)'};
            border: 2px solid hsl(142, 76%, 36%);
            border-radius: 6px;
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
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2"
                >

              <!-- Left pillar -->
              <path d="M4 21V6" />

              <!-- left pillar top -->
              <path d="m4 3v2" />

              <!-- Right pillar -->
              <path d="M20 21V6" />

              <!-- right pillar top -->
              <path d="m20 3v2" />
                
              <!-- Top arch / institute entry -->
              <path d="M4 9C3 9.5 8 3 12 3s9 7.5 8 6" />

              <!-- Gate bars -->
              <path d="M9 19V12" />
              <path d="M12 19V3" />
              <path d="M15 19V12" />

              <!-- Ground line -->
              <path d="M5 19H19" />

            </svg>
          </div>
        `;
      } else if (markerType === 'registration') {
        // Registration desk marker with clipboard icon
        markerHTML = `
          <div style="
            background-color: ${isSelected ? 'hsl(280, 76%, 56%)' : 'hsl(0, 0%, 100%)'};
            color: ${isSelected ? 'hsl(0, 0%, 100%)' : 'hsl(280, 76%, 56%)'};
            border: 2px solid hsl(280, 76%, 56%);
            border-radius: 6px;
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
            <svg fill="#000000" width="16" height="16" viewBox="0 0 16 16" id="register-16px" xmlns="http://www.w3.org/2000/svg">
              <path id="Path_184" data-name="Path 184" d="M57.5,41a.5.5,0,0,0-.5.5V43H47V31h2v.5a.5.5,0,0,0,.5.5h5a.5.5,0,0,0,.5-.5V31h2v.5a.5.5,0,0,0,1,0v-1a.5.5,0,0,0-.5-.5H55v-.5A1.5,1.5,0,0,0,53.5,28h-3A1.5,1.5,0,0,0,49,29.5V30H46.5a.5.5,0,0,0-.5.5v13a.5.5,0,0,0,.5.5h11a.5.5,0,0,0,.5-.5v-2A.5.5,0,0,0,57.5,41ZM50,29.5a.5.5,0,0,1,.5-.5h3a.5.5,0,0,1,.5.5V31H50Zm11.854,4.646-2-2a.5.5,0,0,0-.708,0l-6,6A.5.5,0,0,0,53,38.5v2a.5.5,0,0,0,.5.5h2a.5.5,0,0,0,.354-.146l6-6A.5.5,0,0,0,61.854,34.146ZM54,40V38.707l5.5-5.5L60.793,34.5l-5.5,5.5Zm-2,.5a.5.5,0,0,1-.5.5h-2a.5.5,0,0,1,0-1h2A.5.5,0,0,1,52,40.5Zm0-3a.5.5,0,0,1-.5.5h-2a.5.5,0,0,1,0-1h2A.5.5,0,0,1,52,37.5ZM54.5,35h-5a.5.5,0,0,1,0-1h5a.5.5,0,0,1,0,1Z" transform="translate(-46 -28)"/>
            </svg>
          </div>
        `;
      } else if (markerType === 'amphitheatre') {
        // Amphitheatre marker with bowl/arena seating icon
        markerHTML = `
          <div style="
            background-color: ${isSelected ? 'hsl(25, 95%, 53%)' : 'hsl(0, 0%, 100%)'};
            color: ${isSelected ? 'hsl(0, 0%, 100%)' : 'hsl(25, 95%, 53%)'};
            border: 2px solid hsl(25, 95%, 53%);
            border-radius: 6px;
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
            <svg width="16" height="16" viewBox="0 0 32 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <!-- Side walls -->
              <line x1="2" y1="3" x2="2" y2="22"/>
              <line x1="30" y1="3" x2="30" y2="22"/>
              
              <!-- Top arch -->
              <path d="M 2 3 Q 16 0, 30 3" stroke-width="2"/>
              
              <!-- Seating tiers (concentric arcs) -->
              <path d="M 4 6 Q 16 4, 28 6"/>
              <path d="M 5 9 Q 16 7, 27 9"/>
              <path d="M 6 12 Q 16 10, 26 12"/>
              <path d="M 8 15 Q 16 13, 24 15"/>
              
              <!-- Center stage (ellipse) -->
              <ellipse cx="16" cy="19" rx="7" ry="3" stroke-width="1.5"/>
              
              <!-- Base platforms -->
              <line x1="2" y1="22" x2="9" y2="22" stroke-width="2"/>
              <line x1="23" y1="22" x2="30" y2="22" stroke-width="2"/>
            </svg>
          </div>
        `;
      } else if (markerType === 'speaker') {
        // Speaker marker with podium and presenter icon
        markerHTML = `
          <div style="
            background-color: ${isSelected ? 'hsl(200, 95%, 45%)' : 'hsl(0, 0%, 100%)'};
            color: ${isSelected ? 'hsl(0, 0%, 100%)' : 'hsl(200, 95%, 45%)'};
            border: 2px solid hsl(200, 95%, 45%);
            border-radius: 6px;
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
            <svg width="18" height="18" viewBox="0 0 24 24"
                fill="none" xmlns="http://www.w3.org/2000/svg"
                stroke="currentColor"
                stroke-linecap="round" stroke-linejoin="round">

              <!-- Head -->
              <circle cx="10" cy="7" r="2.5"/>

              <!-- Body -->
              <path d="M6.5 14 C6.5 9.5 12 9.5 13.5 13 V14"/>

              <!-- Podium top -->
              <path d="M3 14H18L17 18H4L3 14Z"/>

              <!-- Podium base -->
              <path d="M5 18H16L15 22H6L5 18Z"/>

              <!-- Microphone stand -->
              <path d="M17 11V14"/>

              <line x1="16" y1="10" x2="17" y2="11"/>

              <!-- Microphone head -->
              <circle cx="15" cy="8.5" r="1.2"/>

            </svg>

          </div>
        `;
      } else {
        // Default pin marker
        markerHTML = `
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
      }
      
      el.innerHTML = markerHTML;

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
      map.current.fitBounds(bounds, { padding: 50, maxZoom: 15 });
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
