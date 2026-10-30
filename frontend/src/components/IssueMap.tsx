import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { Crosshair, Volume2, Layers, AlertTriangle, ShieldCheck, CheckCircle2, RefreshCw } from 'lucide-react';
import { Issue, DamageType } from '../types';
import { useLanguage } from '../hooks/useLanguage';

interface IssueMapProps {
  issues: Issue[];
  selectedIssueId?: number;
  onMarkerClick?: (issueId: number) => void;
  height?: string;
  showLegend?: boolean;
}

export const IssueMap: React.FC<IssueMapProps> = ({
  issues,
  selectedIssueId,
  onMarkerClick,
  height = '540px',
  showLegend = true,
}) => {
  const { language, t } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersMapRef = useRef<Map<number, L.Marker>>(new Map());

  const [activeIssue, setActiveIssue] = useState<Issue | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [filterDamageType, setFilterDamageType] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  // Speak report details aloud (Tamil, English, Hindi)
  const speakReportDetails = (issue: Issue) => {
    if (!window.speechSynthesis) {
      alert('Speech synthesis is not supported on this device.');
      return;
    }
    window.speechSynthesis.cancel();

    let textToSpeak = '';
    const damageLabel = issue.damage_type || issue.category_name || 'Road damage';
    const locationDesc = issue.address || issue.locality;
    const statusDesc = issue.status;

    if (language === 'ta') {
      textToSpeak = `புகார் எண் ${issue.reference_id || issue.id}. பாதிப்பு வகை: ${damageLabel}. இடம்: ${locationDesc}. தற்போதைய நிலை: ${statusDesc}.`;
    } else if (language === 'hi') {
      textToSpeak = `रिपोर्ट संख्या ${issue.reference_id || issue.id}. क्षति प्रकार: ${damageLabel}. स्थान: ${locationDesc}. वर्तमान स्थिति: ${statusDesc}.`;
    } else {
      textToSpeak = `Report ID ${issue.reference_id || issue.id}. Road damage type: ${damageLabel}. Location: ${locationDesc}. Current status: ${statusDesc}.`;
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  // Helper: Create Accessible Leaflet Marker Icon with distinct shapes, symbols & colors
  const createMarkerIcon = (issue: Issue, isSelected: boolean) => {
    const isResolved = issue.status === 'RESOLVED';
    const isUrgent = issue.severity === 'URGENT' || issue.priority === 'URGENT';
    const damageType = issue.damage_type || 'POTHOLE';

    // Distinct background color & symbol
    let bg = '#5E8B80';
    let symbol = '⚠️';
    let borderRadius = '50%';
    let transform = 'none';

    if (isResolved) {
      bg = '#183B35';
      symbol = '✓';
      borderRadius = '6px';
    } else if (damageType === 'POTHOLE') {
      bg = isUrgent ? '#DC2626' : '#EA580C';
      symbol = '⬤';
      borderRadius = '50%';
    } else if (damageType === 'CRACKED_ROAD') {
      bg = '#D97706';
      symbol = '⚡';
      borderRadius = '4px';
      transform = 'rotate(45deg)';
    } else if (damageType === 'BROKEN_SURFACE') {
      bg = '#9333EA';
      symbol = '■';
      borderRadius = '2px';
    } else if (damageType === 'WATERLOGGING') {
      bg = '#0284C7';
      symbol = '💧';
      borderRadius = '50% 50% 50% 0';
      transform = 'rotate(-45deg)';
    } else {
      bg = '#475569';
      symbol = '▲';
      borderRadius = '4px';
    }

    const size = isSelected ? 34 : 26;
    const border = isSelected ? '3px solid #FBBF24' : '2px solid white';
    const zIndex = isSelected ? 1000 : 100;

    return L.divIcon({
      className: 'custom-road-marker',
      html: `
        <div style="
          background-color: ${bg};
          width: ${size}px;
          height: ${size}px;
          border-radius: ${borderRadius};
          transform: ${transform};
          border: ${border};
          box-shadow: 0 3px 8px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: ${isSelected ? 14 : 11}px;
          font-weight: bold;
          z-index: ${zIndex};
          cursor: pointer;
        ">
          <span style="transform: ${transform !== 'none' ? 'rotate(45deg)' : 'none'}; line-height: 1;">
            ${symbol}
          </span>
        </div>
      `,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -size / 2],
    });
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [13.0601, 80.2458], // Centered over Chennai
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    markersLayerGroupRef.current = layerGroup;
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Markers when issues, filters, or selectedIssueId change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = markersLayerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markersMapRef.current.clear();

    // Filter only valid coordinates: Latitude -90 to 90, Longitude -180 to 180
    const validIssues = issues.filter(
      (i) =>
        i.latitude !== null &&
        i.latitude !== undefined &&
        i.longitude !== null &&
        i.longitude !== undefined &&
        i.latitude >= -90 &&
        i.latitude <= 90 &&
        i.longitude >= -180 &&
        i.longitude <= 180 &&
        (filterDamageType === 'ALL' || i.damage_type === filterDamageType) &&
        (filterStatus === 'ALL' ||
          (filterStatus === 'UNRESOLVED' ? i.status !== 'RESOLVED' : i.status === filterStatus))
    );

    validIssues.forEach((issue) => {
      const isSelected = selectedIssueId === issue.id;
      const marker = L.marker([issue.latitude!, issue.longitude!], {
        icon: createMarkerIcon(issue, isSelected),
      });

      // Bind click
      marker.on('click', () => {
        setActiveIssue(issue);
        if (onMarkerClick) {
          onMarkerClick(issue.id);
        }
      });

      marker.addTo(layerGroup);
      markersMapRef.current.set(issue.id, marker);
    });

    // If selectedIssueId is provided, zoom to that issue
    if (selectedIssueId) {
      const selected = validIssues.find((i) => i.id === selectedIssueId);
      if (selected && selected.latitude && selected.longitude) {
        map.setView([selected.latitude, selected.longitude], 15, { animate: true });
        setActiveIssue(selected);
      }
    } else if (validIssues.length > 0) {
      // Fit bounds if no specific issue selected
      const bounds = L.latLngBounds(validIssues.map((i) => [i.latitude!, i.longitude!]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [issues, selectedIssueId, filterDamageType, filterStatus, language]);

  // Locate Me: Fly to current browser GPS coordinates
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const map = mapInstanceRef.current;
        if (map) {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          map.setView([lat, lng], 15, { animate: true });

          // Add a temporary blue pulse circle for current user position
          const userCircle = L.circle([lat, lng], {
            radius: pos.coords.accuracy || 25,
            color: '#2563EB',
            fillColor: '#3B82F6',
            fillOpacity: 0.25,
          }).addTo(map);

          setTimeout(() => {
            userCircle.remove();
          }, 8000);
        }
      },
      (err) => {
        setIsLocating(false);
        alert('Could not access current location. Please ensure location permission is allowed.');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const validPlotCount = issues.filter(
    (i) => i.latitude !== null && i.latitude !== undefined && i.longitude !== null && i.longitude !== undefined
  ).length;
  const noCoordCount = issues.length - validPlotCount;

  return (
    <div className="relative rounded-2xl overflow-hidden border border-bordercol shadow-sm bg-white">
      {/* Top Filter and Controls Bar */}
      <div className="p-3 bg-white/95 backdrop-blur-md border-b border-bordercol flex flex-wrap items-center justify-between gap-2.5 z-10">
        <div className="flex flex-wrap items-center gap-2">
          {/* Damage Type Filter */}
          <select
            value={filterDamageType}
            onChange={(e) => setFilterDamageType(e.target.value)}
            className="px-2.5 py-1 text-xs rounded-lg border border-bordercol bg-white text-navy font-semibold focus:outline-none focus:ring-2 focus:ring-teal/30"
          >
            <option value="ALL">{t('categoryFilter')}: {t('filterAll')}</option>
            <option value="POTHOLE">{t('damagePOTHOLE')}</option>
            <option value="CRACKED_ROAD">{t('damageCRACKED_ROAD')}</option>
            <option value="BROKEN_SURFACE">{t('damageBROKEN_SURFACE')}</option>
            <option value="WATERLOGGING">{t('damageWATERLOGGING')}</option>
            <option value="OTHER_ROAD_DAMAGE">{t('damageOTHER_ROAD_DAMAGE')}</option>
          </select>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-2.5 py-1 text-xs rounded-lg border border-bordercol bg-white text-navy font-semibold focus:outline-none focus:ring-2 focus:ring-teal/30"
          >
            <option value="ALL">{t('statusFilter')}: {t('filterAll')}</option>
            <option value="UNRESOLVED">Active / Unresolved Hazards</option>
            <option value="RESOLVED">{t('statusRESOLVED')}</option>
            <option value="IN_PROGRESS">{t('statusIN_PROGRESS')}</option>
            <option value="VERIFIED">{t('statusVERIFIED')}</option>
            <option value="SUBMITTED">{t('statusSUBMITTED')}</option>
          </select>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-[11px] font-medium text-muted hidden sm:inline-block">
            {validPlotCount} plotted on map {noCoordCount > 0 ? `(${noCoordCount} landmark-only)` : ''}
          </span>

          {/* Locate Me Button */}
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={isLocating}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal text-white hover:bg-teal-dark transition-colors shadow-2xs"
            title="Locate my position on map"
          >
            <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
            <span>{isLocating ? 'Locating...' : 'Locate Me'}</span>
          </button>
        </div>
      </div>

      {/* Main Leaflet Map View */}
      <div ref={mapContainerRef} style={{ height }} className="w-full z-0 relative" />

      {/* Accessible Interactive Map Legend */}
      {showLegend && (
        <div className="absolute bottom-4 left-4 z-10 bg-white/95 backdrop-blur-md p-3 rounded-xl border border-bordercol shadow-lg max-w-xs text-[11px] space-y-1.5 hidden md:block">
          <div className="font-bold text-navy text-xs border-b border-bordercol pb-1 flex items-center justify-between">
            <span>Road Damage Legend</span>
            <span className="text-[10px] text-muted font-normal">Shapes & Icons</span>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-0.5">
            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-orange-600 border border-white shadow-2xs flex items-center justify-center text-[8px] text-white font-bold">⬤</span>
              <span className="text-navy font-medium">Pothole</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded bg-amber-600 border border-white shadow-2xs flex items-center justify-center text-[8px] text-white font-bold rotate-45">⚡</span>
              <span className="text-navy font-medium">Cracked Road</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-purple-600 border border-white shadow-2xs flex items-center justify-center text-[8px] text-white font-bold">■</span>
              <span className="text-navy font-medium">Broken Surface</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-t-full bg-sky-600 border border-white shadow-2xs flex items-center justify-center text-[8px] text-white font-bold">💧</span>
              <span className="text-navy font-medium">Waterlogging</span>
            </div>
            <div className="flex items-center space-x-1.5 col-span-2 pt-1 border-t border-bordercol">
              <span className="w-3.5 h-3.5 rounded bg-forest border border-white shadow-2xs flex items-center justify-center text-[9px] text-white font-bold">✓</span>
              <span className="text-forest font-bold">Resolved & Repaired</span>
            </div>
          </div>
        </div>
      )}

      {/* Selected Marker Details Bottom Sheet / Panel */}
      {activeIssue && (
        <div className="absolute bottom-4 right-4 z-20 bg-white rounded-2xl border border-bordercol shadow-2xl p-4 max-w-sm sm:max-w-md w-full animate-fade-in space-y-3">
          <div className="flex items-start justify-between gap-2 border-b border-bordercol pb-2.5">
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="text-[11px] font-mono font-bold text-teal bg-teal/10 px-2 py-0.5 rounded">
                  {activeIssue.reference_id || `#${activeIssue.id}`}
                </span>
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                  {activeIssue.damage_type || activeIssue.category_name || 'Road Hazard'}
                </span>
              </div>
              <h4 className="font-bold text-sm text-navy mt-1 line-clamp-1">
                {activeIssue.title}
              </h4>
            </div>

            <button
              onClick={() => setActiveIssue(null)}
              className="text-muted hover:text-navy text-xs font-bold p-1 rounded-md"
            >
              ✕
            </button>
          </div>

          <p className="text-xs text-muted line-clamp-2">
            {activeIssue.description}
          </p>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-warm/70 p-2 rounded-lg border border-bordercol">
              <span className="text-muted block text-[10px]">Location & Precision</span>
              <span className="font-semibold text-navy truncate block">
                {activeIssue.locality}, {activeIssue.city}
              </span>
              <span className="text-[10px] text-forest font-medium">
                {activeIssue.location_type || 'GPS'}
              </span>
            </div>

            <div className="bg-warm/70 p-2 rounded-lg border border-bordercol">
              <span className="text-muted block text-[10px]">Status & Progress</span>
              <span className="font-semibold text-navy block">
                {activeIssue.status}
              </span>
              <span className="text-[10px] text-teal font-medium">
                {activeIssue.repair_progress ? `${activeIssue.repair_progress}% Repaired` : 'Assigned'}
              </span>
            </div>
          </div>

          {/* Action Buttons: Listen aloud & Full Details */}
          <div className="flex items-center space-x-2 pt-1">
            <button
              type="button"
              onClick={() => speakReportDetails(activeIssue)}
              className="flex-1 inline-flex items-center justify-center space-x-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-sage/60 hover:bg-sage text-forest border border-forest/20 transition-colors"
              title="Speak report details aloud without private reporter details"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Listen Details</span>
            </button>

            <Link
              to={`/issues/${activeIssue.id}`}
              className="flex-1 inline-flex items-center justify-center space-x-1 px-3 py-2 text-xs font-semibold rounded-lg bg-forest text-white hover:bg-forest-light transition-colors shadow-2xs"
            >
              <span>View Details &rarr;</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
