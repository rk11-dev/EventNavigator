import { Calendar, Clock, MapPin, Navigation } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/lib/analytics';
import { navigateToEvent } from '@/lib/navigation';

interface EventCardProps {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  category: string;
  latitude: number;
  longitude: number;
  isSelected: boolean;
  onClick: () => void;
  onShowRoute?: (latitude: number, longitude: number, title: string) => void;
}

export default function EventCard({
  id,
  title,
  date,
  time,
  location,
  description,
  category,
  latitude,
  longitude,
  isSelected,
  onClick,
  onShowRoute
}: EventCardProps) {
  const handleClick = () => {
    onClick();
    trackEvent('event_clicked', 'events', title);
  };

  const handleGetDirections = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigateToEvent({ latitude, longitude, eventTitle: title });
  };

  const handleShowRoute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onShowRoute) {
      onShowRoute(latitude, longitude, title);
    }
  };

  return (
    <Card
      className={`p-4 cursor-pointer transition-all hover-elevate active-elevate-2 ${
        isSelected ? 'ring-2 ring-primary' : ''
      }`}
      onClick={handleClick}
      data-testid={`card-event-${id}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="text-lg font-semibold text-foreground" data-testid={`text-event-title-${id}`}>
          {title}
        </h3>
        <Badge variant="secondary" className="shrink-0" data-testid={`badge-category-${id}`}>
          {category}
        </Badge>
      </div>
      
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="w-4 h-4 shrink-0" />
          <span data-testid={`text-date-${id}`}>{date}</span>
        </div>
        
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="w-4 h-4 shrink-0" />
          <span data-testid={`text-time-${id}`}>{time}</span>
        </div>
        
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="w-4 h-4 shrink-0" />
          <span data-testid={`text-location-${id}`}>{location}</span>
        </div>
      </div>
      
      <p className="mt-3 text-sm text-foreground/80 line-clamp-2" data-testid={`text-description-${id}`}>
        {description}
      </p>
      
      <div className="mt-4 flex gap-2">
        {onShowRoute && (
          <Button
            onClick={handleShowRoute}
            variant="default"
            size="sm"
            className="flex-1 gap-2"
            data-testid={`button-show-route-${id}`}
          >
            <MapPin className="w-4 h-4" />
            Show Route
          </Button>
        )}
        <Button
          onClick={handleGetDirections}
          variant="outline"
          size="sm"
          className="flex-1 gap-2"
          data-testid={`button-directions-${id}`}
        >
          <Navigation className="w-4 h-4" />
          Google Maps
        </Button>
      </div>
    </Card>
  );
}
