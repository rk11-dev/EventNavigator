import { trackEvent } from './analytics';

export interface NavigationParams {
  latitude: number;
  longitude: number;
  eventTitle: string;
}

export const navigateToEvent = ({ latitude, longitude, eventTitle }: NavigationParams) => {
  if ('geolocation' in navigator) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude: userLat, longitude: userLng } = position.coords;
        
        const destination = `${latitude},${longitude}`;
        const origin = `${userLat},${userLng}`;
        
        const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
        
        trackEvent('navigation_requested', 'navigation', eventTitle);
        
        window.open(googleMapsUrl, '_blank');
      },
      (error) => {
        console.warn('Geolocation error:', error.message);
        
        const destination = `${latitude},${longitude}`;
        const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${destination}`;
        
        trackEvent('navigation_requested_no_location', 'navigation', eventTitle);
        
        window.open(googleMapsUrl, '_blank');
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
      }
    );
  } else {
    const destination = `${latitude},${longitude}`;
    const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${destination}`;
    
    trackEvent('navigation_requested_no_geolocation', 'navigation', eventTitle);
    
    window.open(googleMapsUrl, '_blank');
  }
};
