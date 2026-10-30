import React, { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminApi } from '../services/api';

export const AdminVerificationsPage: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchVerifications = async () => {
    setIsLoading(true);
    try {
      const data = await adminApi.listVerifications();
      setRequests(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVerifications();
  }, []);

  const handleDecision = async (id: number, decision: 'VERIFIED' | 'REJECTED') => {
    const feedback = prompt(`Enter optional feedback for this decision:`);
    try {
      await adminApi.decideVerification(id, decision, feedback || undefined);
      fetchVerifications();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center space-x-2 text-xs text-muted mb-1">
        <Link to="/admin/dashboard" className="hover:text-navy flex items-center">
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Admin Dashboard
        </Link>
      </div>

      <div className="border-b border-bordercol pb-4">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">
          Partner Verification Requests
        </h1>
        <p className="text-xs text-muted mt-1">
          Review community documentation, NGO credentials, and grant verified status.
        </p>
      </div>

      {isLoading ? (
        <div className="py-24 text-center text-xs text-muted">Loading verification requests...</div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-bordercol p-12 text-center text-xs text-muted">
          No verification requests pending review.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-navy text-sm">Org #{req.org_id}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      req.status === 'VERIFIED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : req.status === 'PENDING'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
                <p className="text-muted leading-relaxed">
                  <strong>Documentation Note:</strong> {req.documentation_note}
                </p>
                <span className="text-[10px] text-muted/70 block">
                  Submitted: {new Date(req.created_at).toLocaleString()}
                </span>
              </div>

              {req.status === 'PENDING' && (
                <div className="flex items-center space-x-2 flex-shrink-0">
                  <button
                    onClick={() => handleDecision(req.id, 'REJECTED')}
                    className="px-3.5 py-2 rounded-lg border border-bordercol text-rose-700 hover:bg-rose-50 font-semibold"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleDecision(req.id, 'VERIFIED')}
                    className="px-4 py-2 rounded-lg bg-forest text-white hover:bg-forest-light font-bold"
                  >
                    Approve & Verify
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

