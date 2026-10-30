import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { MapPin, Crosshair, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { LocationPrecision } from '../types';

interface ReportLocationPickerProps {
  initialLat?: number;
  initialLng?: number;
  initialLandmark?: string;
  initialLocationType?: LocationPrecision;
  onLocationConfirmed: (locationData: {
    latitude?: number;
    longitude?: number;
    locationType: LocationPrecision;
    locationAccuracy?: number;
    landmark?: string;
    addressDescription?: string;
  }) => void;
}

export const ReportLocationPicker: React.FC<ReportLocationPickerProps> = ({
  initialLat = 13.0827,
  initialLng = 80.2707,
  initialLandmark = '',
  initialLocationType = 'MANUAL_MAP',
  onLocationConfirmed,
}) => {
  const { t } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [lat, setLat] = useState<number | undefined>(initialLat);
  const [lng, setLng] = useState<number | undefined>(initialLng);
  const [locationType, setLocationType] = useState<LocationPrecision>(initialLocationType);
  const [accuracy, setAccuracy] = useState<number | undefined>(undefined);
  const [landmark, setLandmark] = useState(initialLandmark);
  const [noCoordinates, setNoCoordinates] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const startLat = lat || 13.0827;
    const startLng = lng || 80.2707;

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLng],
      zoom: 14,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'custom-location-pin',
      html: `
        <div style="background-color: #DC2626; width: 34px; height: 34px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; margin-top: -17px; margin-left: -17px;">
          <div style="width: 10px; height: 10px; background-color: white; border-radius: 50%; transform: rotate(45deg);"></div>
        </div>
      `,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
    });

    const marker = L.marker([startLat, startLng], {
      icon: pinIcon,
      draggable: true,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      const newLat = Number(pos.lat.toFixed(6));
      const newLng = Number(pos.lng.toFixed(6));
      setLat(newLat);
      setLng(newLng);
      setLocationType('MANUAL_MAP');
      setAccuracy(undefined);
      setIsConfirmed(false);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (noCoordinates) return;
      const newLat = Number(e.latlng.lat.toFixed(6));
      const newLng = Number(e.latlng.lng.toFixed(6));
      marker.setLatLng([newLat, newLng]);
      setLat(newLat);
      setLng(newLng);
      setLocationType('MANUAL_MAP');
      setAccuracy(undefined);
      setIsConfirmed(false);
    });

    markerRef.current = marker;
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update map view when coordinates change
  const updateMapPosition = (newLat: number, newLng: number, zoomLevel = 15) => {
    if (mapInstanceRef.current && markerRef.current) {
      markerRef.current.setLatLng([newLat, newLng]);
      mapInstanceRef.current.setView([newLat, newLng], zoomLevel);
    }
  };

  // Request browser geolocation permission and obtain coordinates
  const handleGetGPS = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser. Please select location manually on the map.');
      return;
    }

    setIsLocating(true);
    setLocationError(null);
    setIsConfirmed(false);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const gpsLat = Number(position.coords.latitude.toFixed(6));
        const gpsLng = Number(position.coords.longitude.toFixed(6));
        const gpsAcc = position.coords.accuracy ? Math.round(position.coords.accuracy) : undefined;

        setLat(gpsLat);
        setLng(gpsLng);
        setLocationType('GPS');
        setAccuracy(gpsAcc);
        setNoCoordinates(false);
        setIsLocating(false);

        updateMapPosition(gpsLat, gpsLng, 16);
      },
      (err) => {
        setIsLocating(false);
        let errorMsg = 'Could not access device location. ';
        if (err.code === 1) {
          errorMsg += 'Location permission was denied. You can still click or drag anywhere on the map.';
        } else if (err.code === 2) {
          errorMsg += 'GPS position unavailable. Please choose location on the map manually.';
        } else {
          errorMsg += 'Location request timed out. Please choose location on the map manually.';
        }
        setLocationError(errorMsg);
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 10000,
      }
    );
  };

  const handleToggleNoCoordinates = (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setNoCoordinates(checked);
    setIsConfirmed(false);
    if (checked) {
      setLocationType('APPROXIMATE_LANDMARK');
    } else {
      setLocationType('MANUAL_MAP');
      if (lat && lng) {
        updateMapPosition(lat, lng);
      }
    }
  };

  const handleConfirmLocation = () => {
    if (!noCoordinates && (lat === undefined || lng === undefined)) {
      setLocationError('Please select a valid point on the map or check the landmark-only option.');
      return;
    }

    if (noCoordinates && !landmark.trim()) {
      setLocationError('Please describe the landmark or road intersection if exact GPS coordinates are unavailable.');
      return;
    }

    setLocationError(null);
    setIsConfirmed(true);

    onLocationConfirmed({
      latitude: noCoordinates ? undefined : lat,
      longitude: noCoordinates ? undefined : lng,
      locationType: noCoordinates ? (landmark.trim() ? 'APPROXIMATE_LANDMARK' : 'UNAVAILABLE') : locationType,
      locationAccuracy: noCoordinates ? undefined : accuracy,
      landmark: landmark.trim() || undefined,
      addressDescription: landmark.trim() || undefined,
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-bordercol p-4 sm:p-6 space-y-4 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-bordercol pb-4">
        <div>
          <h3 className="text-base font-bold text-navy flex items-center space-x-2">
            <MapPin className="w-5 h-5 text-forest" />
            <span>{t('locPickerTitle')}</span>
          </h3>
          <p className="text-xs text-muted mt-0.5">
            {t('locPickerManualNotice')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleGetGPS}
          disabled={isLocating}
          className="inline-flex items-center justify-center space-x-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal text-white hover:bg-teal-dark transition-colors shadow-2xs disabled:opacity-50"
        >
          <Crosshair className={`w-4 h-4 ${isLocating ? 'animate-spin' : ''}`} />
          <span>{isLocating ? 'Detecting GPS...' : t('locPickerGPSButton')}</span>
        </button>
      </div>

      {locationError && (
        <div className="flex items-start space-x-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{locationError}</span>
        </div>
      )}

      {/* Map Container */}
      <div className={`relative transition-opacity ${noCoordinates ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
        <div
          ref={mapContainerRef}
          className="w-full h-72 sm:h-80 rounded-xl overflow-hidden border border-bordercol shadow-inner z-0"
        />

        {/* Floating precision tag on map */}
        {!noCoordinates && lat && lng && (
          <div className="absolute top-3 right-3 z-10 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-lg border border-bordercol text-[11px] font-semibold text-navy shadow-md flex items-center space-x-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                locationType === 'GPS' ? 'bg-emerald-500' : 'bg-blue-500'
              }`}
            />
            <span>
              {locationType === 'GPS'
                ? `${t('locPrecisionGPS')} ${accuracy ? `(±${accuracy}m)` : ''}`
                : t('locPrecisionManual')}
            </span>
          </div>
        )}
      </div>

      {/* Coordinate & Accuracy Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div className="p-3 rounded-lg bg-warm/80 border border-bordercol">
          <span className="text-[11px] font-medium text-muted block mb-1">
            {t('locPickerCoordinatesLabel')}
          </span>
          <span className="text-xs font-mono font-bold text-navy">
            {!noCoordinates && lat && lng
              ? `${lat.toFixed(6)}° N, ${lng.toFixed(6)}° E`
              : 'Coordinates not provided (Landmark only)'}
          </span>
        </div>

        <div className="p-3 rounded-lg bg-warm/80 border border-bordercol flex flex-col justify-between">
          <span className="text-[11px] font-medium text-muted block mb-1">
            Classification & Accuracy
          </span>
          <span className="text-xs font-semibold text-navy flex items-center space-x-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                noCoordinates
                  ? 'bg-amber-500'
                  : locationType === 'GPS'
                  ? 'bg-emerald-500'
                  : 'bg-blue-500'
              }`}
            />
            <span>
              {noCoordinates
                ? t('locPrecisionLandmark')
                : locationType === 'GPS'
                ? `${t('locPrecisionGPS')} ${accuracy ? `(±${accuracy}m)` : ''}`
                : t('locPrecisionManual')}
            </span>
          </span>
        </div>
      </div>

      {/* Landmark / Cross Street input */}
      <div>
        <label className="block text-xs font-semibold text-navy mb-1">
          {t('locPickerLandmarkLabel')}
        </label>
        <input
          type="text"
          value={landmark}
          onChange={(e) => {
            setLandmark(e.target.value);
            setIsConfirmed(false);
          }}
          placeholder="e.g. Opposite Bus Stop, Near Anna Statue, Junction with 4th Main Road"
          className="w-full px-3 py-2 text-xs rounded-lg border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
        />
      </div>

      {/* Fallback Checkbox when user cannot provide GPS */}
      <div className="flex items-center space-x-2 pt-1">
        <input
          type="checkbox"
          id="noCoordsCheckbox"
          checked={noCoordinates}
          onChange={handleToggleNoCoordinates}
          className="h-4 w-4 rounded border-gray-300 text-forest focus:ring-forest cursor-pointer"
        />
        <label htmlFor="noCoordsCheckbox" className="text-xs text-muted cursor-pointer font-medium">
          {t('locPickerNoCoordsCheckbox')}
        </label>
      </div>

      {/* Confirmation Button */}
      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-bordercol">
        {isConfirmed ? (
          <div className="flex items-center space-x-2 text-emerald-700 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{t('locPickerConfirmedNotice')}</span>
          </div>
        ) : (
          <div className="text-xs text-muted flex items-center space-x-1.5">
            <Info className="w-4 h-4 text-teal flex-shrink-0" />
            <span>Please confirm the location before submitting report.</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleConfirmLocation}
          className={`w-full sm:w-auto px-5 py-2 text-xs font-bold rounded-lg transition-all shadow-xs flex items-center justify-center space-x-2 ${
            isConfirmed
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
              : 'bg-forest hover:bg-forest-light text-white'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isConfirmed ? 'Location Confirmed ✓' : t('locPickerConfirmButton')}</span>
        </button>
      </div>
    </div>
  );
};

