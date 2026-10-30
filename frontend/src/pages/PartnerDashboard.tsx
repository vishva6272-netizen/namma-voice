import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  ShieldCheck,
  Mail,
  ListTodo,
  Users,
  Package,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Plus
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { dashboardsApi, collabApi } from '../services/api';
import { Collaboration, CollaborationInvitation, Task } from '../types';

export const PartnerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<{
    org_id?: number;
    org_name?: string;
    verification_status?: string;
    active_collaborations: Collaboration[];
    pending_invitations: CollaborationInvitation[];
    urgent_tasks: Task[];
    volunteer_opportunities_count: number;
    total_contributions_count: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboard = () => {
    dashboardsApi
      .partner()
      .then(setData)
      .catch(console.error)
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleRespondInvitation = async (invId: number, decision: 'ACCEPTED' | 'DECLINED') => {
    try {
      await collabApi.respondInvitation(invId, decision);
      fetchDashboard();
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (isLoading) {
    return <div className="py-24 text-center text-xs text-muted">Loading partner workspace dashboard...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-bordercol pb-6">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-tight">
              {data?.org_name || 'Community Partner Workspace'}
            </h1>
            {data?.verification_status === 'VERIFIED' ? (
              <span className="flex items-center text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                Verified Partner
              </span>
            ) : (
              <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                Verification Pending
              </span>
            )}
          </div>
          <p className="text-xs text-muted mt-1">
            Coordinate civic initiatives, assign ground tasks, and record resource contributions.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/partner/profile"
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-bordercol bg-white text-navy hover:bg-slate-50"
          >
            Org Profile & Settings
          </Link>
          <Link
            to="/partner/collaborations"
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-forest text-white hover:bg-forest-light flex items-center space-x-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Collaboration</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-bordercol p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted font-medium">Active Collaborations</span>
            <Briefcase className="w-4 h-4 text-teal" />
          </div>
          <p className="text-2xl font-extrabold text-navy mt-2">
            {data?.active_collaborations.length || 0}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted font-medium">Pending Invitations</span>
            <Mail className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold text-navy mt-2">
            {data?.pending_invitations.length || 0}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted font-medium">Open Volunteer Drives</span>
            <Users className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-extrabold text-navy mt-2">
            {data?.volunteer_opportunities_count || 0}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted font-medium">Pledged Contributions</span>
            <Package className="w-4 h-4 text-forest" />
          </div>
          <p className="text-2xl font-extrabold text-navy mt-2">
            {data?.total_contributions_count || 0}
          </p>
        </div>
      </div>

      {/* Pending Invitations Section */}
      {data?.pending_invitations && data.pending_invitations.length > 0 && (
        <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-amber-950 flex items-center">
            <Mail className="w-4 h-4 mr-2 text-amber-700" />
            Collaboration Invitations Awaiting Your Decision ({data.pending_invitations.length})
          </h2>

          <div className="space-y-3">
            {data.pending_invitations.map((inv) => (
              <div
                key={inv.id}
                className="bg-white p-4 rounded-xl border border-amber-200 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
              >
                <div>
                  <h4 className="font-bold text-navy">{inv.issue_title || 'Civic Issue'}</h4>
                  <p className="text-muted text-[11px] mt-0.5">{inv.message || 'Invitation to lead or assist ground response team.'}</p>
                  <span className="text-[10px] text-muted/70 block mt-1">Invited by: {inv.sender_name}</span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleRespondInvitation(inv.id, 'DECLINED')}
                    className="px-3 py-1.5 rounded-lg border border-bordercol text-rose-700 hover:bg-rose-50 font-semibold"
                  >
                    Decline
                  </button>
                  <button
                    onClick={() => handleRespondInvitation(inv.id, 'ACCEPTED')}
                    className="px-3 py-1.5 rounded-lg bg-forest text-white hover:bg-forest-light font-semibold"
                  >
                    Accept & Team Up
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Initiatives & Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Active Collaborations */}
        <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-bordercol pb-3">
            <h3 className="font-bold text-navy text-sm flex items-center">
              <Briefcase className="w-4 h-4 text-teal mr-2" />
              Active Partner Collaborations
            </h3>
            <Link to="/partner/collaborations" className="text-xs font-semibold text-teal hover:underline">
              View All
            </Link>
          </div>

          <div className="divide-y divide-bordercol/60">
            {data?.active_collaborations && data.active_collaborations.length > 0 ? (
              data.active_collaborations.map((collab) => (
                <div key={collab.id} className="py-3.5 flex items-center justify-between text-xs">
                  <div>
                    <Link
                      to={`/partner/collaborations/${collab.id}`}
                      className="font-bold text-navy hover:text-teal block"
                    >
                      {collab.title}
                    </Link>
                    <p className="text-[11px] text-muted line-clamp-1">{collab.objective}</p>
                    <div className="pt-1 text-[10px] text-muted space-x-2">
                      <span>{collab.completed_tasks_count}/{collab.tasks_count} tasks</span>
                      <span>&bull;</span>
                      <span>{collab.members_count} partner orgs</span>
                    </div>
                  </div>

                  <Link
                    to={`/partner/collaborations/${collab.id}`}
                    className="p-1.5 rounded-lg text-teal hover:bg-sage/40"
                    title="Open Workspace"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              ))
            ) : (
              <p className="py-6 text-xs text-muted text-center">
                No active collaborations. Browse verified civic issues and initiate action.
              </p>
            )}
          </div>
        </div>

        {/* Urgent Tasks */}
        <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-bordercol pb-3">
            <h3 className="font-bold text-navy text-sm flex items-center">
              <ListTodo className="w-4 h-4 text-forest mr-2" />
              Tasks Due Soon
            </h3>
          </div>

          <div className="divide-y divide-bordercol/60">
            {data?.urgent_tasks && data.urgent_tasks.length > 0 ? (
              data.urgent_tasks.map((task) => (
                <div key={task.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <h5 className="font-semibold text-navy">{task.title}</h5>
                    <p className="text-[11px] text-muted">{task.description || 'No additional details'}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                      {task.priority}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-50 text-teal-800">
                      {task.status}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-6 text-xs text-muted text-center">All ground tasks are completed!</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

