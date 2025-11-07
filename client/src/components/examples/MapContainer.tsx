import MapContainer from '../MapContainer';

const mockEvents = [
  {
    id: '1',
    title: 'Tech Conference 2025',
    date: 'Nov 15, 2025',
    time: '9:00 AM',
    location: 'Moscone Center',
    description: 'Annual technology conference',
    latitude: 37.7844,
    longitude: -122.4016,
    category: 'Technology'
  },
  {
    id: '2',
    title: 'Art Gallery Opening',
    date: 'Nov 20, 2025',
    time: '6:00 PM',
    location: 'SFMOMA',
    description: 'Contemporary art exhibition',
    latitude: 37.7857,
    longitude: -122.4011,
    category: 'Art'
  }
];

export default function MapContainerExample() {
  return (
    <MapContainer 
      events={mockEvents}
      selectedEventId={null}
      onEventSelect={(id) => console.log('Selected event:', id)}
    />
  );
}
