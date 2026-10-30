import React, { useState, useEffect } from 'react';
import { Mail, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { collabApi } from '../services/api';
import { CollaborationInvitation } from '../types';

export const PartnerInvitationsPage: React.FC = () => {
  const [invitations, setInvitations] = useState<CollaborationInvitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchInvitations = async () => {
    setIsLoading(true);
    try {
      const data = await collabApi.listInvitations();
      setInvitations(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, []);

  const handleRespond = async (invId: number, decision: 'ACCEPTED' | 'DECLINED') => {
    try {
      await collabApi.respondInvitation(invId, decision);
      fetchInvitations();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-bordercol pb-4">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">Collaboration Invitations</h1>
        <p className="text-xs text-muted mt-1">
          Review partnership requests from moderators and fellow organisations.
        </p>
      </div>

      {isLoading ? (
        <div className="py-24 text-center text-xs text-muted">Loading invitations...</div>
      ) : invitations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-bordercol p-12 text-center text-xs text-muted">
          No pending invitations for your organisation.
        </div>
      ) : (
        <div className="space-y-4">
          {invitations.map((inv) => (
            <div
              key={inv.id}
              className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-navy text-sm">{inv.issue_title}</h3>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      inv.status === 'ACCEPTED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : inv.status === 'PENDING'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {inv.status}
                  </span>
                </div>
                <p className="text-muted leading-relaxed">{inv.message || 'Invitation to join response initiative.'}</p>
                <span className="text-[10px] text-muted/70 block">
                  Invited by: {inv.sender_name} &bull; {new Date(inv.created_at).toLocaleDateString()}
                </span>
              </div>

              {inv.status === 'PENDING' && (
                <div className="flex items-center space-x-2 flex-shrink-0">
                  <button
                    onClick={() => handleRespond(inv.id, 'DECLINED')}
                    className="px-3.5 py-2 rounded-lg border border-bordercol text-rose-700 hover:bg-rose-50 font-semibold"
                  >
                    Decline
                  </button>
                  <button
                    onClick={() => handleRespond(inv.id, 'ACCEPTED')}
                    className="px-4 py-2 rounded-lg bg-forest text-white hover:bg-forest-light font-bold"
                  >
                    Accept Invitation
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

