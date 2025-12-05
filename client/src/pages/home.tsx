import { useState, useRef } from 'react';
import Header from '@/components/Header';
import MapContainer, { MapContainerRef } from '@/components/MapContainer';
import EventList from '@/components/EventList';
import { ChevronDown } from 'lucide-react';

const mockEvents = [
  {
    id: '1',
    title: 'SHL',
    date: 'Nov 15, 2025',
    time: '9:00 AM',
    location: 'Infinity tower, Cyberhub, Gurugram',
    description: 'SHL Office',
    latitude: 28.496197,
    longitude: 77.091531,
    category: 'Technology'
  },
//   {
//     id: '2',
//     title: 'Tech Talk: AI in 2025',
//     date: 'Jan 7, 2026',
//     time: '6:00 PM',
//     location: 'Main Auditorium',
//     description: 'A session about emerging AI trends.',
//     latitude: 12.9719,
//     longitude: 77.5945,
//     category: 'Technology'
//   },
  {
    id: '3',
    title: 'Food & Wine Festival',
    date: 'Nov 22, 2025',
    time: '12:00 PM',
    location: 'Social',
    description: 'Taste the best cuisine from top local restaurants paired with premium wines from Napa Valley and Sonoma County.',
    latitude: 28.494297,
    longitude: 77.087851,
    category: 'Food'
  },
  {
      id: '4',
      title: 'Drinks',
      date: 'Nov 22, 2025',
      time: '12:00 PM',
      location: 'Diablo',
      description: 'Enjoy handcrafted cocktails and a curated selection of spirits in a chic setting.',
      latitude: 28.497297,
      longitude: 77.089551,
      category: 'Drinks'
    }
//   {
//     id: '4',
//     title: 'Jazz in the Park',
//     date: 'Nov 25, 2025',
//     time: '5:00 PM',
//     location: 'Golden Gate Park',
//     description: 'Free outdoor jazz concert featuring local musicians. Bring a blanket and enjoy an evening of great music under the stars.',
//     latitude: 37.7694,
//     longitude: -122.4862,
//     category: 'Music'
//   },
//   {
//     id: '5',
//     title: 'Startup Pitch Night',
//     date: 'Nov 28, 2025',
//     time: '7:00 PM',
//     location: 'WeWork Embarcadero',
//     description: 'Watch innovative startups pitch their ideas to a panel of investors. Networking session follows presentations.',
//     latitude: 37.7955,
//     longitude: -122.3988,
//     category: 'Business'
//   },
//   {
//     id: '6',
//     title: 'Yoga in the Presidio',
//     date: 'Nov 30, 2025',
//     time: '8:00 AM',
//     location: 'Presidio of San Francisco',
//     description: 'Start your morning with an outdoor yoga session overlooking the Golden Gate Bridge. All levels welcome.',
//     latitude: 37.7989,
//     longitude: -122.4662,
//     category: 'Wellness'
//   }
];

export default function Home() {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const mapRef = useRef<MapContainerRef>(null);

  const handleShowRoute = (latitude: number, longitude: number, title: string) => {
    mapRef.current?.showRoute(latitude, longitude, title);
    // Scroll to map
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden">
      <Header />
      
      <div className="flex-1 overflow-y-auto snap-y snap-mandatory">
        <div className="h-[70vh] md:h-[70vh] min-h-[400px] snap-start relative">
          <MapContainer
            ref={mapRef}
            events={mockEvents}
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
            events={mockEvents}
            selectedEventId={selectedEventId}
            onEventSelect={setSelectedEventId}
            onShowRoute={handleShowRoute}
          />
        </div>
      </div>
    </div>
  );
}
