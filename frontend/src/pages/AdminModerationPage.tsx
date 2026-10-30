import React, { useState, useEffect } from 'react';
import { ShieldAlert, CheckCircle2, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dashboardsApi, adminApi } from '../services/api';
import { Issue } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export const AdminModerationPage: React.FC = () => {
  const [data, setData] = useState<{
    pending_flags_count: number;
    pending_issues_review_count: number;
    flagged_items: any[];
    under_review_issues: Issue[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchModeration = async () => {
    setIsLoading(true);
    try {
      const res = await dashboardsApi.moderator();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchModeration();
  }, []);

  const handleReviewFlag = async (flagId: number, decision: 'REVIEWED' | 'DISMISSED', action?: string) => {
    try {
      await adminApi.reviewFlag(flagId, decision, action);
      fetchModeration();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center space-x-2 text-xs text-muted mb-1">
        <Link to="/admin/dashboard" className="hover:text-navy flex items-center">
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Dashboard
        </Link>
      </div>

      <div className="border-b border-bordercol pb-4">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">Civic Content Moderation</h1>
        <p className="text-xs text-muted mt-1">
          Review community flagged items, offensive content, and unreviewed citizen submissions.
        </p>
      </div>

      {isLoading ? (
        <div className="py-24 text-center text-xs text-muted">Loading moderation queue...</div>
      ) : (
        <div className="space-y-8">
          {/* Flagged Items Queue */}
          <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-navy flex items-center">
              <ShieldAlert className="w-4 h-4 text-rose-600 mr-2" />
              Flagged Content Queue ({data?.flagged_items.length || 0})
            </h2>

            {data?.flagged_items && data.flagged_items.length > 0 ? (
              <div className="space-y-3">
                {data.flagged_items.map((flag) => (
                  <div
                    key={flag.id}
                    className="p-4 rounded-xl border border-rose-200 bg-rose-50/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center space-x-2 font-bold text-navy">
                        <span>{flag.target_info}</span>
                        <span className="text-[10px] bg-rose-200 text-rose-800 px-1.5 py-0.2 rounded">
                          Flagged
                        </span>
                      </div>
                      <p className="text-muted mt-1"><strong>Reason:</strong> {flag.reason}</p>
                      <span className="text-[10px] text-muted/70 block mt-0.5">
                        Flagged by: {flag.flagged_by} &bull; {new Date(flag.created_at).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <button
                        onClick={() => handleReviewFlag(flag.id, 'DISMISSED')}
                        className="px-3 py-1.5 rounded-lg border border-bordercol text-slate-700 hover:bg-slate-100 font-semibold"
                      >
                        Dismiss Flag
                      </button>
                      <button
                        onClick={() => handleReviewFlag(flag.id, 'REVIEWED', 'HIDDEN')}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white hover:bg-rose-700 font-bold"
                      >
                        Hide Content
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted text-center py-4">No content currently flagged by community members.</p>
            )}
          </div>

          {/* Unreviewed Issues Submissions */}
          <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-navy">Submissions Awaiting Initial Review</h2>

            {data?.under_review_issues && data.under_review_issues.length > 0 ? (
              <div className="divide-y divide-bordercol/60">
                {data.under_review_issues.map((iss) => (
                  <div key={iss.id} className="py-3.5 flex items-center justify-between text-xs">
                    <div>
                      <Link to={`/issues/${iss.id}`} className="font-bold text-navy hover:text-teal block">
                        #{iss.id} &bull; {iss.title}
                      </Link>
                      <p className="text-[11px] text-muted">{iss.locality}, {iss.city} &bull; Priority: {iss.priority}</p>
                    </div>

                    <div className="flex items-center space-x-3">
                      <StatusBadge status={iss.status} />
                      <Link
                        to={`/issues/${iss.id}`}
                        className="px-3 py-1 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-navy-light"
                      >
                        Review
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted text-center py-4">All submitted issues have been reviewed.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

