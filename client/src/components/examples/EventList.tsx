import EventList from '../EventList';

const mockEvents = [
  {
    id: '1',
    title: 'Tech Conference 2025',
    date: 'Nov 15, 2025',
    time: '9:00 AM',
    location: 'Moscone Center, San Francisco',
    description: 'Annual technology conference featuring the latest innovations',
    category: 'Technology'
  },
  {
    id: '2',
    title: 'Art Gallery Opening',
    date: 'Nov 20, 2025',
    time: '6:00 PM',
    location: 'SFMOMA, San Francisco',
    description: 'Contemporary art exhibition showcasing local artists',
    category: 'Art'
  },
  {
    id: '3',
    title: 'Food & Wine Festival',
    date: 'Nov 22, 2025',
    time: '12:00 PM',
    location: 'Ferry Building',
    description: 'Taste the best cuisine from top local restaurants',
    category: 'Food'
  }
];

export default function EventListExample() {
  return (
    <div className="h-96">
      <EventList
        events={mockEvents}
        selectedEventId={null}
        onEventSelect={(id) => console.log('Selected:', id)}
      />
    </div>
  );
}
