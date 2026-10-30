import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, List, Map as MapIcon, PlusCircle, RefreshCw } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { issuesApi, categoriesApi } from '../services/api';
import { Issue, IssueCategory, IssueStatus } from '../types';
import { IssueCard } from '../components/IssueCard';
import { IssueMap } from '../components/IssueMap';

export const ExploreIssuesPage: React.FC = () => {
  const { language, t } = useLanguage();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [categories, setCategories] = useState<IssueCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedLocality, setSelectedLocality] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  const fetchIssues = async () => {
    setIsLoading(true);
    try {
      const data = await issuesApi.list({
        category_id: selectedCategory,
        status: selectedStatus || undefined,
        locality: selectedLocality || undefined,
        search: searchTerm || undefined,
      });
      setIssues(data);
    } catch (err) {
      console.error('Failed to fetch issues:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    categoriesApi.list().then(setCategories).catch(console.error);
  }, []);

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchIssues();
    }, 250);
    return () => clearTimeout(delayDebounce);
  }, [selectedCategory, selectedStatus, selectedLocality, searchTerm]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-bordercol pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">
            {t('navExplore')}
          </h1>
          <p className="text-sm text-muted mt-1">
            Browse and monitor community problems across Chennai and Tamil Nadu neighbourhoods.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* List / Map Switch */}
          <div className="inline-flex rounded-lg border border-bordercol p-1 bg-white shadow-2xs">
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                viewMode === 'list' ? 'bg-forest text-white' : 'text-muted hover:text-navy'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>{t('viewList')}</span>
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                viewMode === 'map' ? 'bg-forest text-white' : 'text-muted hover:text-navy'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>{t('viewMap')}</span>
            </button>
          </div>

          <Link
            to="/my-reports/new"
            className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-forest text-white hover:bg-forest-light shadow-xs transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t('navReportIssue')}</span>
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-bordercol p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
          />
        </div>

        {/* Category */}
        <div>
          <select
            value={selectedCategory || ''}
            onChange={(e) => setSelectedCategory(e.target.value ? Number(e.target.value) : undefined)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-bordercol bg-white focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal font-medium text-navy"
          >
            <option value="">{t('categoryFilter')}: {t('filterAll')}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {language === 'ta' ? cat.name_ta : cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Status */}
        <div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-bordercol bg-white focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal font-medium text-navy"
          >
            <option value="">{t('statusFilter')}: {t('filterAll')}</option>
            <option value="SUBMITTED">{t('statusSUBMITTED')}</option>
            <option value="UNDER_REVIEW">{t('statusUNDER_REVIEW')}</option>
            <option value="VERIFIED">{t('statusVERIFIED')}</option>
            <option value="PARTNER_MATCHING">{t('statusPARTNER_MATCHING')}</option>
            <option value="IN_PROGRESS">{t('statusIN_PROGRESS')}</option>
            <option value="ON_HOLD">{t('statusON_HOLD')}</option>
            <option value="RESOLVED">{t('statusRESOLVED')}</option>
          </select>
        </div>

        {/* Locality Input */}
        <div>
          <input
            type="text"
            value={selectedLocality}
            onChange={(e) => setSelectedLocality(e.target.value)}
            placeholder="Locality (e.g. Velachery, Adyar)..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
          />
        </div>
      </div>

      {/* Main Content: List or Map */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-8 h-8 text-forest animate-spin" />
          <p className="text-xs text-muted font-medium">Fetching verified community issues...</p>
        </div>
      ) : issues.length === 0 ? (
        <div className="bg-white rounded-2xl border border-bordercol p-12 text-center max-w-lg mx-auto space-y-3">
          <p className="font-bold text-navy text-base">{t('noIssuesFound')}</p>
          <p className="text-xs text-muted leading-relaxed">{t('noIssuesSubtext')}</p>
          <div className="pt-2">
            <Link
              to="/my-reports/new"
              className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-forest text-white"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t('navReportIssue')}</span>
            </Link>
          </div>
        </div>
      ) : viewMode === 'list' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {issues.map((issue) => (
            <IssueCard key={issue.id} issue={issue} />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <IssueMap issues={issues} height="600px" />
          <p className="text-center text-xs text-muted">
            Click on any marker to view the issue status, locality, and open the full action detail page.
          </p>
        </div>
      )}
    </div>
  );
};

