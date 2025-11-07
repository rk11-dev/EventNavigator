import { useState } from 'react';
import Header from '@/components/Header';
import MapContainer from '@/components/MapContainer';
import EventList from '@/components/EventList';

const mockEvents = [
  {
    id: '1',
    title: 'Tech Conference 2025',
    date: 'Nov 15, 2025',
    time: '9:00 AM',
    location: 'Moscone Center, San Francisco',
    description: 'Join us for the biggest technology conference of the year featuring keynote speakers from leading tech companies, hands-on workshops, and networking opportunities.',
    latitude: 37.7844,
    longitude: -122.4016,
    category: 'Technology'
  },
  {
    id: '2',
    title: 'Art Gallery Opening',
    date: 'Nov 20, 2025',
    time: '6:00 PM',
    location: 'SFMOMA, San Francisco',
    description: 'Contemporary art exhibition showcasing the works of emerging local artists. Wine and hors d\'oeuvres will be served.',
    latitude: 37.7857,
    longitude: -122.4011,
    category: 'Art'
  },
  {
    id: '3',
    title: 'Food & Wine Festival',
    date: 'Nov 22, 2025',
    time: '12:00 PM',
    location: 'Ferry Building Marketplace',
    description: 'Taste the best cuisine from top local restaurants paired with premium wines from Napa Valley and Sonoma County.',
    latitude: 37.7956,
    longitude: -122.3934,
    category: 'Food'
  },
  {
    id: '4',
    title: 'Jazz in the Park',
    date: 'Nov 25, 2025',
    time: '5:00 PM',
    location: 'Golden Gate Park',
    description: 'Free outdoor jazz concert featuring local musicians. Bring a blanket and enjoy an evening of great music under the stars.',
    latitude: 37.7694,
    longitude: -122.4862,
    category: 'Music'
  },
  {
    id: '5',
    title: 'Startup Pitch Night',
    date: 'Nov 28, 2025',
    time: '7:00 PM',
    location: 'WeWork Embarcadero',
    description: 'Watch innovative startups pitch their ideas to a panel of investors. Networking session follows presentations.',
    latitude: 37.7955,
    longitude: -122.3988,
    category: 'Business'
  },
  {
    id: '6',
    title: 'Yoga in the Presidio',
    date: 'Nov 30, 2025',
    time: '8:00 AM',
    location: 'Presidio of San Francisco',
    description: 'Start your morning with an outdoor yoga session overlooking the Golden Gate Bridge. All levels welcome.',
    latitude: 37.7989,
    longitude: -122.4662,
    category: 'Wellness'
  }
];

export default function Home() {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  return (
    <div className="flex flex-col h-screen w-full">
      <Header />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="h-[70vh] w-full">
          <MapContainer
            events={mockEvents}
            selectedEventId={selectedEventId}
            onEventSelect={setSelectedEventId}
          />
        </div>
        
        <div className="flex-1 border-t">
          <EventList
            events={mockEvents}
            selectedEventId={selectedEventId}
            onEventSelect={setSelectedEventId}
          />
        </div>
      </div>
    </div>
  );
}
