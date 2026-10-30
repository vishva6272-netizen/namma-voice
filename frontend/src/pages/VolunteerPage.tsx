import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HeartHandshake,
  MapPin,
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  Send,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { volunteersApi } from '../services/api';
import { VolunteerOpportunity, VolunteerApplication } from '../types';

export const VolunteerPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [opportunities, setOpportunities] = useState<VolunteerOpportunity[]>([]);
  const [myApplications, setMyApplications] = useState<VolunteerApplication[]>([]);
  const [selectedOpp, setSelectedOpp] = useState<VolunteerOpportunity | null>(null);
  const [applyMessage, setApplyMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const opps = await volunteersApi.listOpportunities();
      setOpportunities(opps);
      if (isAuthenticated) {
        const apps = await volunteersApi.getMyApplications();
        setMyApplications(apps);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [isAuthenticated]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login?redirect=/volunteer');
      return;
    }
    if (!selectedOpp) return;

    try {
      await volunteersApi.applyOpportunity(selectedOpp.id, applyMessage.trim());
      setSuccessMsg(`Successfully applied for "${selectedOpp.title}"! The partner organisation will review your application.`);
      setSelectedOpp(null);
      setApplyMessage('');
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="border-b border-bordercol pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-teal">Youth & Civic Mobilisation</span>
        <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1">
          Volunteer Action Drives
        </h1>
        <p className="text-sm text-muted mt-1 max-w-3xl leading-relaxed">
          Lend your hands and skills to local neighbourhood initiatives. Join verified partner drives to patch roads, clear canal bottlenecks, plant trees, and survey accessibility barriers.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center">
          <CheckCircle2 className="w-4 h-4 mr-2 flex-shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Two Column Layout: Open Opportunities (Left 8) and My Applications (Right 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <h2 className="text-lg font-bold text-navy">Open Volunteer Opportunities</h2>

          {isLoading ? (
            <div className="py-20 text-center text-xs text-muted">Loading opportunities...</div>
          ) : opportunities.length === 0 ? (
            <div className="bg-white rounded-xl border border-bordercol p-10 text-center text-xs text-muted">
              No active volunteer drives currently scheduled. Check back soon!
            </div>
          ) : (
            <div className="space-y-4">
              {opportunities.map((opp) => (
                <div
                  key={opp.id}
                  className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs flex flex-col justify-between space-y-4 hover:border-teal transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-forest bg-sage/70 px-2 py-0.5 rounded">
                        {opp.org_name || 'Community Partner'}
                      </span>
                      <span className="text-[11px] font-semibold text-muted">
                        Capacity: {opp.accepted_count} / {opp.capacity} Joined
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-navy">{opp.title}</h3>
                    <p className="text-xs text-muted leading-relaxed">{opp.description}</p>

                    <div className="pt-2 flex flex-wrap gap-4 text-xs text-navy/80">
                      <span className="flex items-center">
                        <MapPin className="w-3.5 h-3.5 text-teal mr-1 flex-shrink-0" />
                        {opp.location}
                      </span>
                      {opp.event_date && (
                        <span className="flex items-center">
                          <Calendar className="w-3.5 h-3.5 text-teal mr-1 flex-shrink-0" />
                          {new Date(opp.event_date).toLocaleDateString()}
                        </span>
                      )}
                      {opp.skills_required && (
                        <span className="flex items-center">
                          <Users className="w-3.5 h-3.5 text-teal mr-1 flex-shrink-0" />
                          Skills: {opp.skills_required}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-bordercol/60 flex items-center justify-between">
                    <Link
                      to={`/partner/collaborations/${opp.collaboration_id}`}
                      className="text-xs font-semibold text-muted hover:text-navy"
                    >
                      View Linked Initiative &rarr;
                    </Link>

                    {opp.is_user_applied ? (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg">
                        &check; Application Submitted
                      </span>
                    ) : (
                      <button
                        onClick={() => setSelectedOpp(opp)}
                        disabled={opp.accepted_count >= opp.capacity}
                        className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-bold hover:bg-forest-light disabled:opacity-50"
                      >
                        {opp.accepted_count >= opp.capacity ? 'Capacity Full' : 'Apply to Volunteer'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Applications (Right 4) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-navy flex items-center">
              <Clock className="w-4 h-4 text-teal mr-2" />
              My Volunteer Applications
            </h3>

            {!isAuthenticated ? (
              <p className="text-xs text-muted py-4 text-center">
                Sign in to view your volunteer history and commitments.
              </p>
            ) : myApplications.length === 0 ? (
              <p className="text-xs text-muted py-4 text-center">
                You haven't applied for any volunteer drives yet.
              </p>
            ) : (
              <div className="space-y-3">
                {myApplications.map((app) => (
                  <div key={app.id} className="p-3 rounded-xl border border-bordercol/80 bg-slate-50 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-navy">{app.opportunity_title}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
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
                    {app.message && <p className="text-[11px] text-muted">{app.message}</p>}
                    <span className="text-[10px] text-muted/70 block">
                      Applied: {new Date(app.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      {selectedOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-navy text-base">Volunteer Application</h3>
            <p className="text-xs text-muted">
              Applying for: <strong>{selectedOpp.title}</strong> organised by {selectedOpp.org_name}.
            </p>

            <form onSubmit={handleApply} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1">
                  Message / Availability Note (Optional)
                </label>
                <textarea
                  value={applyMessage}
                  onChange={(e) => setApplyMessage(e.target.value)}
                  placeholder="e.g. Engineering student with safety kit available Saturday morning..."
                  rows={3}
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedOpp(null)}
                  className="px-4 py-2 rounded-lg border border-bordercol text-xs font-semibold text-muted hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-bold hover:bg-forest-light"
                >
                  Confirm & Apply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

