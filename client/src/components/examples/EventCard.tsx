import EventCard from '../EventCard';

export default function EventCardExample() {
  return (
    <div className="p-4 max-w-md">
      <EventCard
        id="1"
        title="Tech Conference 2025"
        date="Nov 15, 2025"
        time="9:00 AM"
        location="Moscone Center, San Francisco"
        description="Join us for the biggest technology conference of the year featuring keynote speakers, workshops, and networking opportunities."
        category="Technology"
        isSelected={false}
        onClick={() => console.log('Event clicked')}
      />
    </div>
  );
}
