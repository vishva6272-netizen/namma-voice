import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Plus, ChevronRight, CheckCircle2 } from 'lucide-react';
import { collabApi, issuesApi } from '../services/api';
import { Collaboration, Issue } from '../types';

export const PartnerCollaborationsPage: React.FC = () => {
  const [collaborations, setCollaborations] = useState<Collaboration[]>([]);
  const [verifiedIssues, setVerifiedIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal to initiate collaboration
  const [showModal, setShowModal] = useState(false);
  const [selectedIssueId, setSelectedIssueId] = useState<number | ''>('');
  const [initiativeTitle, setInitiativeTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [collabs, issues] = await Promise.all([
        collabApi.list(),
        issuesApi.list({ status: 'VERIFIED' }),
      ]);
      setCollaborations(collabs);
      setVerifiedIssues(issues);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssueId || !initiativeTitle.trim() || !objective.trim()) return;

    try {
      // Find org id from existing collab or user
      const partnerDash = await fetch('/api/v1/dashboards/partner', {
        headers: { Authorization: `Bearer ${localStorage.getItem('namma_voice_token')}` },
      }).then((r) => r.json());

      if (!partnerDash.org_id) {
        alert('You must have a registered partner organisation first.');
        return;
      }

      await collabApi.create({
        issue_id: Number(selectedIssueId),
        lead_org_id: partnerDash.org_id,
        title: initiativeTitle.trim(),
        objective: objective.trim(),
        internal_notes: internalNotes.trim() || undefined,
      });

      setShowModal(false);
      setInitiativeTitle('');
      setObjective('');
      setInternalNotes('');
      setSelectedIssueId('');
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between border-b border-bordercol pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">Partner Collaborations</h1>
          <p className="text-xs text-muted mt-1">
            Active joint action initiatives addressing community issues.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-light flex items-center space-x-1"
        >
          <Plus className="w-4 h-4" />
          <span>Launch Initiative</span>
        </button>
      </div>

      {isLoading ? (
        <div className="py-24 text-center text-xs text-muted">Loading collaborations...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {collaborations.map((c) => (
            <div key={c.id} className="bg-white p-6 rounded-2xl border border-bordercol shadow-xs flex flex-col justify-between space-y-4 hover:border-teal transition-colors">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sage text-forest">
                    {c.status}
                  </span>
                  <span className="text-[11px] text-muted">
                    {c.completed_tasks_count}/{c.tasks_count} tasks
                  </span>
                </div>

                <h3 className="font-bold text-navy text-base leading-snug">{c.title}</h3>
                <p className="text-xs text-muted line-clamp-2 leading-relaxed">{c.objective}</p>
                <span className="text-[11px] text-teal font-medium block">Lead: {c.lead_org_name}</span>
              </div>

              <div className="pt-3 border-t border-bordercol/60 flex items-center justify-between">
                <span className="text-[11px] text-muted">{c.members_count} team orgs</span>
                <Link
                  to={`/partner/collaborations/${c.id}`}
                  className="text-xs font-bold text-forest hover:text-forest-light flex items-center"
                >
                  <span>Open Workspace</span>
                  <ChevronRight className="w-4 h-4 ml-0.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Launch Initiative Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-navy text-base">Launch Civic Action Initiative</h3>
            <p className="text-xs text-muted">
              Select a verified community issue to establish a dedicated response workspace with task boards and resource tracking.
            </p>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-navy mb-1">Select Verified Issue</label>
                <select
                  required
                  value={selectedIssueId}
                  onChange={(e) => setSelectedIssueId(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-bordercol bg-white focus:outline-none focus:ring-2 focus:ring-teal/30"
                >
                  <option value="">-- Choose verified report --</option>
                  {verifiedIssues.map((iss) => (
                    <option key={iss.id} value={iss.id}>
                      #{iss.id} &bull; {iss.title} ({iss.locality})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-navy mb-1">Initiative Title</label>
                <input
                  type="text"
                  required
                  value={initiativeTitle}
                  onChange={(e) => setInitiativeTitle(e.target.value)}
                  placeholder="e.g. Velachery MRTS Pothole Cold-Patch Action"
                  className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div>
                <label className="block font-bold text-navy mb-1">Objective</label>
                <textarea
                  required
                  rows={2}
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="Goals, safety protocol, and target completion scope..."
                  className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div>
                <label className="block font-bold text-navy mb-1">Private Internal Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Visible only to participating partner team members..."
                  className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-bordercol font-semibold text-muted hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-forest text-white font-bold hover:bg-forest-light"
                >
                  Launch Workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

