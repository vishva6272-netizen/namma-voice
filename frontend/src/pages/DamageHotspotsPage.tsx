import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  ShieldCheck,
  BarChart3,
  TrendingUp,
  MapPin,
  AlertTriangle,
  RefreshCw,
  Info,
  CheckCircle2,
  PieChart as PieIcon,
  Layers
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  Legend
} from 'recharts';
import { issuesApi } from '../services/api';
import { HotspotData } from '../types';
import { useLanguage } from '../hooks/useLanguage';

export const DamageHotspotsPage: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<HotspotData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLocality, setSelectedLocality] = useState<string>('');

  useEffect(() => {
    setIsLoading(true);
    issuesApi
      .getHotspots({ locality: selectedLocality || undefined })
      .then(setData)
      .catch((err) => {
        console.error('Failed to load hotspots analytics:', err);
      })
      .finally(() => setIsLoading(false));
  }, [selectedLocality]);

  const COLORS = ['#183B35', '#0D9488', '#EA580C', '#D97706', '#9333EA', '#DC2626', '#3B82F6'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-bordercol pb-6">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-teal mb-1">
            <Flame className="w-4 h-4 text-orange-600" />
            <span>Spatial Road Damage Intelligence</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-tight">
            {t('hotspotsTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1 max-w-3xl leading-relaxed">
            {t('hotspotsSubhead')}
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/nearby"
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-bordercol bg-white text-navy hover:bg-slate-50 transition-colors shadow-2xs"
          >
            {t('navNearby')}
          </Link>
          <Link
            to="/detect"
            className="px-4 py-2 text-xs font-bold rounded-lg bg-forest hover:bg-forest-light text-white transition-colors shadow-xs"
          >
            Report Hazard
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-8 h-8 text-forest animate-spin" />
          <p className="text-xs text-muted font-medium">Aggregating road damage spatial database metrics...</p>
        </div>
      ) : !data || data.total_reports === 0 ? (
        <div className="bg-white rounded-2xl border border-bordercol p-12 text-center max-w-lg mx-auto space-y-3">
          <Info className="w-10 h-10 text-teal mx-auto" />
          <h3 className="font-bold text-navy text-base">{t('noHotspotsFound')}</h3>
          <p className="text-xs text-muted leading-relaxed">
            There are currently no persistent road damage records matching the query in the database.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Top Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-2xl border border-bordercol p-4 shadow-xs">
              <span className="text-[11px] text-muted font-medium block mb-1">{t('totalReports')}</span>
              <span className="text-2xl font-black text-navy">{data.total_reports}</span>
            </div>

            <div className="bg-white rounded-2xl border border-amber-200 bg-amber-50/20 p-4 shadow-xs">
              <span className="text-[11px] text-amber-800 font-medium block mb-1">{t('unresolvedCount')}</span>
              <span className="text-2xl font-black text-amber-900">{data.unresolved_count}</span>
            </div>

            <div className="bg-white rounded-2xl border border-emerald-200 bg-emerald-50/20 p-4 shadow-xs">
              <span className="text-[11px] text-emerald-800 font-medium block mb-1">{t('resolvedCount')}</span>
              <span className="text-2xl font-black text-emerald-900">{data.resolved_count}</span>
            </div>

            <div className="bg-white rounded-2xl border border-bordercol p-4 shadow-xs">
              <span className="text-[11px] text-teal font-medium block mb-1">{t('verifiedCount')}</span>
              <span className="text-2xl font-black text-navy">{data.verified_count}</span>
            </div>

            <div className="bg-white rounded-2xl border border-bordercol p-4 shadow-xs">
              <span className="text-[11px] text-muted font-medium block mb-1">{t('pendingVerificationCount')}</span>
              <span className="text-2xl font-black text-navy">{data.pending_verification_count}</span>
            </div>
          </div>

          {/* Charts Row: Localities Breakdown + Damage Category Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Localities Bar Chart */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-bordercol pb-3">
                <div>
                  <h3 className="font-bold text-sm text-navy">{t('localitiesBreakdown')}</h3>
                  <span className="text-[11px] text-muted">Neighbourhoods with highest report densities</span>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.localities} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                    <XAxis
                      dataKey="locality"
                      tick={{ fontSize: 11, fill: '#697780' }}
                      interval={0}
                      angle={-25}
                      textAnchor="end"
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#697780' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E5EEE8',
                        borderRadius: '8px',
                        fontSize: '11px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      }}
                    />
                    <Bar dataKey="total_reports" name="Total Reports" fill="#183B35" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="unresolved_reports" name="Unresolved" fill="#EA580C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Damage Category Pie Chart */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
              <div className="border-b border-bordercol pb-3">
                <h3 className="font-bold text-sm text-navy">{t('damageTypesBreakdown')}</h3>
                <span className="text-[11px] text-muted">Share of reported road damage types</span>
              </div>

              <div className="h-72 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.damage_categories}
                      dataKey="count"
                      nameKey="damage_type"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      innerRadius={45}
                      paddingAngle={3}
                      label={({ name, percent }: any) => `${name || 'Other'} (${((percent || 0) * 100).toFixed(0)}%)`}
                      labelLine={false}
                    >
                      {data.damage_categories.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E5EEE8',
                        borderRadius: '8px',
                        fontSize: '11px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Table: Neighbourhood Hotspot Clusters */}
          <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-bordercol pb-3">
              <div>
                <h3 className="font-bold text-sm text-navy">Neighbourhood Cluster Table</h3>
                <span className="text-[11px] text-muted">Calculated from verified database records</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-bordercol text-muted font-bold">
                    <th className="py-2.5 px-3">Neighbourhood / Locality</th>
                    <th className="py-2.5 px-3 text-center">Total Reports</th>
                    <th className="py-2.5 px-3 text-center">Unresolved Hazards</th>
                    <th className="py-2.5 px-3 text-center">Approx Center (Lat, Lng)</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bordercol/50">
                  {data.localities.map((loc, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3 font-semibold text-navy flex items-center space-x-1.5">
                        <MapPin className="w-3.5 h-3.5 text-forest" />
                        <span>{loc.locality}</span>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-navy">{loc.total_reports}</td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                          {loc.unresolved_reports} active
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-[11px] text-muted">
                        {loc.center_lat && loc.center_lng
                          ? `${loc.center_lat}°, ${loc.center_lng}°`
                          : 'Landmarks only'}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link
                          to={`/nearby?locality=${encodeURIComponent(loc.locality)}`}
                          className="text-forest hover:text-forest-light font-bold hover:underline"
                        >
                          View Map &rarr;
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

