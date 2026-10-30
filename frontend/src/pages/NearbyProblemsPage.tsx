import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  List,
  Map as MapIcon,
  Search,
  Filter,
  RefreshCw,
  PlusCircle,
  Volume2,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { issuesApi } from '../services/api';
import { Issue, DamageType, IssuePriority, IssueStatus } from '../types';
import { IssueMap } from '../components/IssueMap';
import { IssueCard } from '../components/IssueCard';
import { VoiceAssistant } from '../components/VoiceAssistant';

export const NearbyProblemsPage: React.FC = () => {
  const { language, t } = useLanguage();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIssueId, setSelectedIssueId] = useState<number | undefined>(undefined);
  const [viewMode, setViewMode] = useState<'both' | 'map' | 'list'>('both');

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [damageType, setDamageType] = useState<string>('ALL');
  const [severity, setSeverity] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [dateRange, setDateRange] = useState<string>('ALL');

  // Load issues from backend
  const fetchIssues = async () => {
    setIsLoading(true);
    try {
      let unresolvedOnly = false;
      let resolvedOnly = false;
      let statusParam: string | undefined = undefined;

      if (statusFilter === 'UNRESOLVED') {
        unresolvedOnly = true;
      } else if (statusFilter === 'RESOLVED') {
        resolvedOnly = true;
      } else if (statusFilter !== 'ALL') {
        statusParam = statusFilter;
      }

      const data = await issuesApi.list({
        damage_type: damageType === 'ALL' ? undefined : damageType,
        severity: severity === 'ALL' ? undefined : severity,
        status: statusParam,
        unresolved_only: unresolvedOnly,
        resolved_only: resolvedOnly,
        search: searchTerm || undefined,
      });

      setIssues(data);
    } catch (err) {
      console.error('Failed to load road problems:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchIssues();
    }, 200);
    return () => clearTimeout(timer);
  }, [damageType, severity, statusFilter, searchTerm]);

  // Voice Assistant command trigger callbacks
  const handleVoiceFilterPotholes = () => {
    setDamageType('POTHOLE');
  };

  const handleVoiceFilterDamaged = () => {
    setDamageType('ALL');
    setStatusFilter('ALL');
  };

  const handleVoiceFilterUnresolved = () => {
    setStatusFilter('UNRESOLVED');
  };

  const handleVoiceOpenMap = () => {
    setViewMode('map');
  };

  // Synchronized Selection: User clicks list item -> scroll & highlight marker
  const handleSelectIssue = (id: number) => {
    setSelectedIssueId(id);
  };

  // Filtered counts
  const plottedCount = issues.filter((i) => i.latitude !== null && i.latitude !== undefined && i.longitude !== null && i.longitude !== undefined).length;
  const noLocationCount = issues.length - plottedCount;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-bordercol pb-6">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-teal mb-1">
            <span>NAMMA VOICE GIS</span>
            <span>•</span>
            <span>Digital Road Damage Map</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-tight">
            {t('navNearby')}
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1 max-w-2xl">
            Live geographic visualization of reported potholes, pavement cracks, and waterlogging across Chennai and Tamil Nadu.
          </p>
        </div>

        {/* View Mode Switcher and New Report CTA */}
        <div className="flex items-center space-x-3">
          <div className="inline-flex rounded-lg border border-bordercol p-1 bg-white shadow-2xs">
            <button
              onClick={() => setViewMode('both')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors hidden lg:inline-flex items-center space-x-1 ${
                viewMode === 'both' ? 'bg-forest text-white' : 'text-muted hover:text-navy'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Split View</span>
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center space-x-1 ${
                viewMode === 'map' ? 'bg-forest text-white' : 'text-muted hover:text-navy'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>{t('viewMap')}</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center space-x-1 ${
                viewMode === 'list' ? 'bg-forest text-white' : 'text-muted hover:text-navy'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>{t('viewList')}</span>
            </button>
          </div>

          <Link
            to="/detect"
            className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-forest hover:bg-forest-light text-white shadow-xs transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t('heroCTADetect')}</span>
          </Link>
        </div>
      </div>

      {/* Voice Assistant Guidance Banner with exact Tamil button label */}
      <VoiceAssistant
        onFilterPotholes={handleVoiceFilterPotholes}
        onFilterDamagedRoads={handleVoiceFilterDamaged}
        onFilterUnresolved={handleVoiceFilterUnresolved}
        onOpenMap={handleVoiceOpenMap}
      />

      {/* Comprehensive Filter Bar */}
      <div className="bg-white rounded-2xl border border-bordercol p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
          />
        </div>

        {/* Damage Category Filter */}
        <div>
          <select
            value={damageType}
            onChange={(e) => setDamageType(e.target.value)}
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-bordercol bg-white text-navy font-semibold focus:outline-none focus:ring-2 focus:ring-teal/30"
          >
            <option value="ALL">{t('categoryFilter')}: {t('filterAll')}</option>
            <option value="POTHOLE">{t('damagePOTHOLE')}</option>
            <option value="CRACKED_ROAD">{t('damageCRACKED_ROAD')}</option>
            <option value="BROKEN_SURFACE">{t('damageBROKEN_SURFACE')}</option>
            <option value="WATERLOGGING">{t('damageWATERLOGGING')}</option>
            <option value="OTHER_ROAD_DAMAGE">{t('damageOTHER_ROAD_DAMAGE')}</option>
          </select>
        </div>

        {/* Severity Filter */}
        <div>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-bordercol bg-white text-navy font-semibold focus:outline-none focus:ring-2 focus:ring-teal/30"
          >
            <option value="ALL">{t('severityFilter')}: {t('filterAll')}</option>
            <option value="LOW">{t('severityLOW')}</option>
            <option value="MEDIUM">{t('severityMEDIUM')}</option>
            <option value="HIGH">{t('severityHIGH')}</option>
            <option value="URGENT">{t('severityURGENT')}</option>
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-bordercol bg-white text-navy font-semibold focus:outline-none focus:ring-2 focus:ring-teal/30"
          >
            <option value="ALL">{t('statusFilter')}: {t('filterAll')}</option>
            <option value="UNRESOLVED">Active / Unresolved Hazards</option>
            <option value="VERIFIED">{t('statusVERIFIED')}</option>
            <option value="IN_PROGRESS">{t('statusIN_PROGRESS')}</option>
            <option value="UNDER_REVIEW">{t('statusUNDER_REVIEW')}</option>
            <option value="RESOLVED">{t('statusRESOLVED')}</option>
          </select>
        </div>

        {/* Summary Count Display */}
        <div className="flex items-center justify-between sm:justify-end px-3 py-1.5 bg-warm rounded-lg border border-bordercol text-xs text-navy font-bold">
          <span>{issues.length} Results</span>
          <span className="text-[11px] text-muted font-normal ml-2">
            ({plottedCount} on map)
          </span>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-8 h-8 text-forest animate-spin" />
          <p className="text-xs text-muted font-medium">Loading digital road damage records from database...</p>
        </div>
      ) : issues.length === 0 ? (
        <div className="bg-white rounded-2xl border border-bordercol p-12 text-center max-w-lg mx-auto space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <h3 className="font-bold text-navy text-base">{t('noIssuesFound')}</h3>
          <p className="text-xs text-muted leading-relaxed">{t('noIssuesSubtext')}</p>
          <div className="pt-2">
            <Link
              to="/detect"
              className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-forest text-white"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t('heroCTADetect')}</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Layout Mode A: Split View (Map on Left, Synchronized List on Right) */}
          {viewMode === 'both' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* GIS Map */}
              <div className="lg:col-span-7 sticky top-20">
                <IssueMap
                  issues={issues}
                  selectedIssueId={selectedIssueId}
                  onMarkerClick={(id) => setSelectedIssueId(id)}
                  height="640px"
                />
              </div>

              {/* Synchronized List */}
              <div className="lg:col-span-5 space-y-3 max-h-[640px] overflow-y-auto pr-1">
                {issues.map((issue) => (
                  <div
                    key={issue.id}
                    onClick={() => handleSelectIssue(issue.id)}
                    className={`cursor-pointer transition-all ${
                      selectedIssueId === issue.id
                        ? 'ring-2 ring-forest rounded-xl shadow-md scale-[1.01]'
                        : ''
                    }`}
                  >
                    <IssueCard issue={issue} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Layout Mode B: Full GIS Map View */}
          {viewMode === 'map' && (
            <div className="space-y-4">
              <IssueMap
                issues={issues}
                selectedIssueId={selectedIssueId}
                onMarkerClick={(id) => setSelectedIssueId(id)}
                height="650px"
              />
              {noLocationCount > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between">
                  <span>
                    Note: {noLocationCount} report(s) have approximate landmark descriptions and cannot be plotted on the map.
                  </span>
                  <button
                    onClick={() => setViewMode('list')}
                    className="font-bold underline ml-2 hover:text-amber-950"
                  >
                    View in List
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Layout Mode C: Full List View */}
          {viewMode === 'list' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {issues.map((issue) => (
                <div
                  key={issue.id}
                  onClick={() => handleSelectIssue(issue.id)}
                  className={`cursor-pointer transition-all ${
                    selectedIssueId === issue.id ? 'ring-2 ring-forest rounded-xl shadow-md' : ''
                  }`}
                >
                  <IssueCard issue={issue} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

