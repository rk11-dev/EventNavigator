import EventCard from './EventCard';

export interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  category: string;
  latitude?: number;
  longitude?: number;
}

interface EventListProps {
  events: Event[];
  selectedEventId: string | null;
  onEventSelect: (eventId: string) => void;
  onShowRoute?: (latitude: number, longitude: number, title: string) => void;
}

export default function EventList({ events, selectedEventId, onEventSelect, onShowRoute }: EventListProps) {
  if (events.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-muted-foreground">No events found</p>
          <p className="text-sm text-muted-foreground mt-1">Check back later for upcoming events</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3 pb-8" data-testid="list-events">
      {events.map((event) => (
        <EventCard
          key={event.id}
          id={event.id}
          title={event.title}
          date={event.date}
          time={event.time}
          location={event.location}
          description={event.description}
          category={event.category}
          latitude={(event as any).latitude}
          longitude={(event as any).longitude}
          isSelected={event.id === selectedEventId}
          onClick={() => onEventSelect(event.id)}
          onShowRoute={onShowRoute}
        />
      ))}
    </div>
  );
}
