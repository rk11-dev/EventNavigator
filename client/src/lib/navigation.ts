import { trackEvent } from './analytics';

export interface NavigationParams {
  latitude: number;
  longitude: number;
  eventTitle: string;
}

export const navigateToEvent = ({ latitude, longitude, eventTitle }: NavigationParams) => {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isAndroid = /Android/.test(navigator.userAgent);
  const destination = `${latitude},${longitude}`;
  function openGoogleMaps(url: string, fallbackUrl: string) {
    const timeout = setTimeout(() => {
      window.open(fallbackUrl, '_blank');
    }, 1500);
    window.open(url, '_blank');
    // If Google Maps app is installed, the browser will switch and timeout won't fire
    // If not, after 1.5s, fallback to web URL
    window.addEventListener('blur', () => clearTimeout(timeout), { once: true });
  }
  if ('geolocation' in navigator) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude: userLat, longitude: userLng } = position.coords;
        const origin = `${userLat},${userLng}`;
        if (isIOS) {
          const googleMapsAppUrl = `comgooglemaps://?saddr=${origin}&daddr=${destination}&directionsmode=driving`;
          const googleMapsWebUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
          trackEvent('navigation_requested', 'navigation', eventTitle);
          openGoogleMaps(googleMapsAppUrl, googleMapsWebUrl);
        } else if (isAndroid) {
          const mapsUrl = `intent://maps.google.com/maps?daddr=${destination}&saddr=${origin}#Intent;package=com.google.android.apps.maps;scheme=https;end`;
          trackEvent('navigation_requested', 'navigation', eventTitle);
          window.open(mapsUrl, '_blank');
        } else {
          const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
          trackEvent('navigation_requested', 'navigation', eventTitle);
          window.open(mapsUrl, '_blank');
        }
      },
      (error) => {
        console.warn('Geolocation error:', error.message);
        if (isIOS) {
          const googleMapsAppUrl = `comgooglemaps://?daddr=${destination}&directionsmode=driving`;
          const googleMapsWebUrl = `https://www.google.com/maps/search/?api=1&query=${destination}`;
          trackEvent('navigation_requested_no_location', 'navigation', eventTitle);
          openGoogleMaps(googleMapsAppUrl, googleMapsWebUrl);
        } else if (isAndroid) {
          const mapsUrl = `intent://maps.google.com/maps?daddr=${destination}#Intent;package=com.google.android.apps.maps;scheme=https;end`;
          trackEvent('navigation_requested_no_location', 'navigation', eventTitle);
          window.open(mapsUrl, '_blank');
        } else {
          const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${destination}`;
          trackEvent('navigation_requested_no_location', 'navigation', eventTitle);
          window.open(mapsUrl, '_blank');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
      }
    );
  } else {
    if (isIOS) {
      const googleMapsAppUrl = `comgooglemaps://?daddr=${destination}&directionsmode=driving`;
      const googleMapsWebUrl = `https://www.google.com/maps/search/?api=1&query=${destination}`;
      trackEvent('navigation_requested_no_geolocation', 'navigation', eventTitle);
      openGoogleMaps(googleMapsAppUrl, googleMapsWebUrl);
    } else if (isAndroid) {
      const mapsUrl = `intent://maps.google.com/maps?daddr=${destination}#Intent;package=com.google.android.apps.maps;scheme=https;end`;
      trackEvent('navigation_requested_no_geolocation', 'navigation', eventTitle);
      window.open(mapsUrl, '_blank');
    } else {
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${destination}`;
      trackEvent('navigation_requested_no_geolocation', 'navigation', eventTitle);
      window.open(mapsUrl, '_blank');
    }
  }
};
