import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  FileText,
  Briefcase,
  HeartHandshake,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Settings,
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
  Pie
} from 'recharts';
import { dashboardsApi } from '../services/api';

interface AdminData {
  total_users: number;
  total_citizens: number;
  total_partners: number;
  total_organisations: number;
  verified_organisations: number;
  total_issues: number;
  resolved_issues: number;
  active_collaborations: number;
  total_volunteer_applications: number;
  total_resource_contributions: number;
  status_distribution: Array<{ status: string; count: number }>;
  category_distribution: Array<{ category_id: number; name: string; name_ta: string; count: number }>;
}

export const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<AdminData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    dashboardsApi
      .admin()
      .then(setData)
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return <div className="py-24 text-center text-xs text-muted">Loading administrative platform analytics...</div>;
  }

  const COLORS = ['#183B35', '#5E8B80', '#E5EEE8', '#24554C', '#3B82F6', '#F59E0B', '#10B981', '#EF4444'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-bordercol pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal">SDG 17 Governance</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-tight mt-1">
            Platform Operations & Analytics
          </h1>
          <p className="text-xs text-muted mt-1">
            Real database metrics monitoring community issue resolution and partner coordination.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/verifications"
            className="px-3 py-1.5 rounded-lg border border-bordercol bg-white text-navy hover:bg-slate-50 text-xs font-semibold"
          >
            Review Verifications
          </Link>
          <Link
            to="/admin/moderation"
            className="px-3 py-1.5 rounded-lg border border-bordercol bg-white text-navy hover:bg-slate-50 text-xs font-semibold"
          >
            Content Moderation
          </Link>
          <Link
            to="/admin/audit-logs"
            className="px-3 py-1.5 rounded-lg bg-navy text-white hover:bg-navy-light text-xs font-semibold"
          >
            Audit Trail
          </Link>
        </div>
      </div>

      {/* Top Level Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-xl border border-bordercol p-4 shadow-xs">
          <span className="text-[11px] text-muted font-medium">Registered Users</span>
          <p className="text-2xl font-black text-navy mt-1">{data?.total_users || 0}</p>
          <span className="text-[10px] text-teal font-semibold block mt-1">
            {data?.total_citizens || 0} Citizens &bull; {data?.total_partners || 0} Partners
          </span>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-4 shadow-xs">
          <span className="text-[11px] text-muted font-medium">Total Issues</span>
          <p className="text-2xl font-black text-navy mt-1">{data?.total_issues || 0}</p>
          <span className="text-[10px] text-emerald-700 font-semibold block mt-1">
            {data?.resolved_issues || 0} Resolved
          </span>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-4 shadow-xs">
          <span className="text-[11px] text-muted font-medium">Verified Orgs</span>
          <p className="text-2xl font-black text-forest mt-1">{data?.verified_organisations || 0}</p>
          <span className="text-[10px] text-muted font-medium block mt-1">
            of {data?.total_organisations || 0} total
          </span>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-4 shadow-xs">
          <span className="text-[11px] text-muted font-medium">Active Collaborations</span>
          <p className="text-2xl font-black text-teal mt-1">{data?.active_collaborations || 0}</p>
          <span className="text-[10px] text-muted block mt-1">Workspaces</span>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-4 shadow-xs">
          <span className="text-[11px] text-muted font-medium">Volunteer Actions</span>
          <p className="text-2xl font-black text-purple-700 mt-1">{data?.total_volunteer_applications || 0}</p>
          <span className="text-[10px] text-muted block mt-1">Applications</span>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-4 shadow-xs">
          <span className="text-[11px] text-muted font-medium">Resource Pledges</span>
          <p className="text-2xl font-black text-navy mt-1">{data?.total_resource_contributions || 0}</p>
          <span className="text-[10px] text-muted block mt-1">Contributions</span>
        </div>
      </div>

      {/* Visualizations with Recharts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Category Breakdown Bar Chart */}
        <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-bordercol pb-3">
            <h3 className="font-bold text-navy text-sm flex items-center">
              <BarChart3 className="w-4 h-4 text-teal mr-2" />
              Issues by Category Breakdown
            </h3>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data?.category_distribution.filter((c) => c.count > 0) || []}
                margin={{ top: 10, right: 10, left: -20, bottom: 40 }}
              >
                <XAxis dataKey="name" angle={-25} textAnchor="end" interval={0} tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#172A3A', color: 'white', borderRadius: '8px', fontSize: '11px' }}
                />
                <Bar dataKey="count" fill="#183B35" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Lifecycle Status Breakdown Pie Chart */}
        <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-bordercol pb-3">
            <h3 className="font-bold text-navy text-sm flex items-center">
              <Layers className="w-4 h-4 text-forest mr-2" />
              Issue Lifecycle Distribution
            </h3>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.status_distribution || []}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ status, count }) => `${status}: ${count}`}
                  labelLine={false}
                >
                  {data?.status_distribution.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#172A3A', color: 'white', borderRadius: '8px', fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

