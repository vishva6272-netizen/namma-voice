import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  FileText,
  Heart,
  HeartHandshake,
  CheckCircle2,
  Clock,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { dashboardsApi } from '../services/api';
import { Issue, VolunteerApplication } from '../types';
import { IssueCard } from '../components/IssueCard';
import { StatusBadge } from '../components/StatusBadge';

export const CitizenDashboard: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<{
    total_reported: number;
    total_in_progress: number;
    total_resolved: number;
    recent_reports: Issue[];
    followed_issues: Issue[];
    volunteer_applications: VolunteerApplication[];
    unread_notifications_count: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    dashboardsApi
      .citizen()
      .then(setData)
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return <div className="py-24 text-center text-xs text-muted">Loading your citizen dashboard...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-bordercol pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-tight">
            Vanakkam, {user?.full_name}!
          </h1>
          <p className="text-xs text-muted mt-1">
            Track your reported neighbourhood problems, followed community issues, and volunteer commitments.
          </p>
        </div>

        <Link
          to="/my-reports/new"
          className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-forest text-white hover:bg-forest-light shadow-xs"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{t('navReportIssue')}</span>
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-bordercol p-5 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-navy">{data?.total_reported || 0}</p>
            <p className="text-xs text-muted font-medium">My Reported Issues</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-5 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal flex items-center justify-center font-bold">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-navy">{data?.total_in_progress || 0}</p>
            <p className="text-xs text-muted font-medium">Active Collaborations</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-5 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-navy">{data?.total_resolved || 0}</p>
            <p className="text-xs text-muted font-medium">Resolved Problems</p>
          </div>
        </div>
      </div>

      {/* My Reports */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy">My Recent Reports</h2>
          <Link to="/my-reports" className="text-xs font-semibold text-teal hover:underline flex items-center">
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        {data?.recent_reports && data.recent_reports.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.recent_reports.map((i) => (
              <IssueCard key={i.id} issue={i} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-bordercol p-8 text-center text-xs text-muted">
            You haven't submitted any civic issues yet. Click "Report an Issue" above to start.
          </div>
        )}
      </div>

      {/* Followed Issues & Volunteer Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Followed Issues */}
        <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
          <h3 className="font-bold text-navy text-sm flex items-center">
            <Heart className="w-4 h-4 text-rose-500 mr-2" />
            Issues You Follow
          </h3>

          <div className="divide-y divide-bordercol/60">
            {data?.followed_issues && data.followed_issues.length > 0 ? (
              data.followed_issues.map((i) => (
                <div key={i.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <Link to={`/issues/${i.id}`} className="font-semibold text-navy hover:text-teal">
                      {i.title}
                    </Link>
                    <p className="text-[11px] text-muted">{i.locality}, {i.city}</p>
                  </div>
                  <StatusBadge status={i.status} />
                </div>
              ))
            ) : (
              <p className="py-4 text-xs text-muted text-center">You are not following any other issues yet.</p>
            )}
          </div>
        </div>

        {/* Volunteer Commitments */}
        <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-navy text-sm flex items-center">
              <HeartHandshake className="w-4 h-4 text-teal mr-2" />
              Volunteer Opportunities & Applications
            </h3>
            <Link to="/volunteer" className="text-[11px] text-forest font-semibold hover:underline">
              Browse More
            </Link>
          </div>

          <div className="divide-y divide-bordercol/60">
            {data?.volunteer_applications && data.volunteer_applications.length > 0 ? (
              data.volunteer_applications.map((app) => (
                <div key={app.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-navy">{app.opportunity_title || 'Civic Drive'}</p>
                    <p className="text-[11px] text-muted">{app.message || 'Standard volunteer pledge'}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      app.status === 'ACCEPTED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : app.status === 'PENDING'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {app.status}
                  </span>
                </div>
              ))
            ) : (
              <p className="py-4 text-xs text-muted text-center">
                No active volunteer applications. Browse open volunteer drives to support your community!
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

