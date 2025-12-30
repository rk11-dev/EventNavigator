import { useState, useRef, useEffect } from 'react';
import Header from '@/components/Header';
import MapContainer, { MapContainerRef } from '@/components/MapContainer';
import EventList from '@/components/EventList';
import { ChevronDown } from 'lucide-react';

export default function Home() {
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const mapRef = useRef<MapContainerRef>(null);

  useEffect(() => {
    fetch('/events.json')
      .then(response => response.json())
      .then(data => {
        setEvents(data);
        setLoading(false);
      })
      .catch(error => {
        console.error('Error loading events:', error);
        setLoading(false);
      });
  }, []);

  const handleShowRoute = (latitude: number, longitude: number, title: string) => {
    mapRef.current?.showRoute(latitude, longitude, title);
    // Scroll to map
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="flex flex-col h-screen w-full overflow-hidden">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading events...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden">
      <Header />
      
      <div className="flex-1 overflow-y-auto snap-y snap-mandatory">
        <div className="h-[70vh] md:h-[70vh] min-h-[400px] snap-start relative">
          <MapContainer
            ref={mapRef}
            events={events}
            selectedEventId={selectedEventId}
            onEventSelect={setSelectedEventId}
          />
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
            <div className="bg-background/80 backdrop-blur-sm rounded-full p-2 shadow-lg border animate-bounce">
              <ChevronDown className="w-5 h-5 text-muted-foreground" />
            </div>
          </div>
        </div>
        
        <div className="min-h-[30vh] snap-start border-t bg-background">
          <div className="sticky top-0 bg-background/95 backdrop-blur-sm border-b px-4 py-3 z-10">
            <h2 className="text-lg font-semibold">Upcoming Events</h2>
          </div>
          <EventList
            events={events}
            selectedEventId={selectedEventId}
            onEventSelect={setSelectedEventId}
            onShowRoute={handleShowRoute}
          />
        </div>
      </div>
    </div>
  );
}
