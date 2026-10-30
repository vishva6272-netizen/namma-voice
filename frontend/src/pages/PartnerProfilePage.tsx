import React, { useState, useEffect } from 'react';
import { ShieldCheck, Building2, CheckCircle2, AlertCircle } from 'lucide-react';
import { orgsApi } from '../services/api';
import { Organisation, OrgType } from '../types';

export const PartnerProfilePage: React.FC = () => {
  const [org, setOrg] = useState<Organisation | null>(null);
  const [name, setName] = useState('');
  const [orgType, setOrgType] = useState<OrgType>('NGO');
  const [description, setDescription] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [areasServed, setAreasServed] = useState('');
  const [expertise, setExpertise] = useState('');
  const [availableResources, setAvailableResources] = useState('');
  const [capacity, setCapacity] = useState(50);

  // Verification request state
  const [verificationNote, setVerificationNote] = useState('');
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifySuccess, setVerifySuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Find current user's org from partner dashboard
    fetch('/api/v1/dashboards/partner', {
      headers: { Authorization: `Bearer ${localStorage.getItem('namma_voice_token')}` },
    })
      .then((r) => r.json())
      .then(async (dash) => {
        if (dash.org_id) {
          const orgData = await orgsApi.get(dash.org_id);
          setOrg(orgData);
          setName(orgData.name);
          setOrgType(orgData.org_type);
          setDescription(orgData.description);
          setContactEmail(orgData.contact_email);
          setContactPhone(orgData.contact_phone || '');
          setWebsite(orgData.website || '');
          setAreasServed(orgData.areas_served);
          setExpertise(orgData.expertise);
          setAvailableResources(orgData.available_resources);
          setCapacity(orgData.volunteer_capacity);
        }
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (org) {
        const updated = await orgsApi.update(org.id, {
          name,
          org_type: orgType,
          description,
          contact_email: contactEmail,
          contact_phone: contactPhone || undefined,
          website: website || undefined,
          areas_served: areasServed,
          expertise,
          available_resources: availableResources,
          volunteer_capacity: capacity,
        });
        setOrg(updated);
      } else {
        const created = await orgsApi.create({
          name,
          org_type: orgType,
          description,
          contact_email: contactEmail,
          contact_phone: contactPhone || undefined,
          website: website || undefined,
          areas_served: areasServed,
          expertise,
          available_resources: availableResources,
          volunteer_capacity: capacity,
        });
        setOrg(created);
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org || !verificationNote.trim()) return;
    try {
      await orgsApi.requestVerification(org.id, verificationNote.trim());
      setShowVerifyModal(false);
      setVerifySuccess(true);
      setTimeout(() => setVerifySuccess(false), 4000);
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (isLoading) {
    return <div className="py-24 text-center text-xs text-muted">Loading organisation settings...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-bordercol pb-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">Organisation Profile & Verification</h1>
          <p className="text-xs text-muted mt-1">Manage public profile, expertise tags, and verification status.</p>
        </div>

        {org && org.verification_status !== 'VERIFIED' && (
          <button
            onClick={() => setShowVerifyModal(true)}
            className="px-4 py-2 rounded-lg bg-teal text-white text-xs font-bold hover:bg-teal-dark flex items-center space-x-1"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Request Official Verification</span>
          </button>
        )}
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs flex items-center">
          <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600" />
          <span>Organisation profile updated successfully!</span>
        </div>
      )}

      {verifySuccess && (
        <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs flex items-center">
          <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600" />
          <span>Verification request submitted for Administrator review!</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-8 shadow-xs space-y-6">
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-navy mb-1">Organisation Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Green Neighbourhood Collective"
                className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 font-medium"
              />
            </div>

            <div>
              <label className="block font-bold text-navy mb-1">Organisation Category</label>
              <select
                value={orgType}
                onChange={(e) => setOrgType(e.target.value as OrgType)}
                className="w-full p-2.5 rounded-xl border border-bordercol bg-white focus:outline-none focus:ring-2 focus:ring-teal/30 font-medium"
              >
                <option value="NGO">Non-Governmental Organisation (NGO)</option>
                <option value="COLLEGE">College / University Group</option>
                <option value="VOLUNTEER_GROUP">Volunteer Group</option>
                <option value="LOCAL_BUSINESS">Local Business</option>
                <option value="COMMUNITY_GROUP">Community Welfare Association</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-navy mb-1">Mission & Description</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What civic work or local causes does your organisation address..."
              className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-navy mb-1">Contact Email</label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="contact@org.org"
                className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
              />
            </div>

            <div>
              <label className="block font-bold text-navy mb-1">Phone</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 44 ..."
                className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
              />
            </div>

            <div>
              <label className="block font-bold text-navy mb-1">Website URL</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-bordercol/60">
            <div>
              <label className="block font-bold text-navy mb-1">Areas & Localities Served</label>
              <input
                type="text"
                required
                value={areasServed}
                onChange={(e) => setAreasServed(e.target.value)}
                placeholder="e.g. Anna Nagar, Kilpauk, Shenoy Nagar, Chennai"
                className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
              />
            </div>

            <div>
              <label className="block font-bold text-navy mb-1">Domain Expertise Tags</label>
              <input
                type="text"
                required
                value={expertise}
                onChange={(e) => setExpertise(e.target.value)}
                placeholder="e.g. Sanitation, Drainage, Roads, Trees"
                className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-navy mb-1">Available Resources & Equipment</label>
              <input
                type="text"
                required
                value={availableResources}
                onChange={(e) => setAvailableResources(e.target.value)}
                placeholder="e.g. 50 Volunteers, Bitumen Mix, Safety Cones"
                className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
              />
            </div>

            <div>
              <label className="block font-bold text-navy mb-1">Volunteer Roster Capacity</label>
              <input
                type="number"
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-forest text-white font-bold hover:bg-forest-light"
            >
              {isSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>

      {/* Verification Request Modal */}
      {showVerifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-navy text-base">Request Official Partner Verification</h3>
            <p className="text-xs text-muted">
              Submit your registration number, website, or reference documentation for review by platform administrators.
            </p>
            <form onSubmit={handleRequestVerification} className="space-y-3">
              <textarea
                required
                rows={3}
                value={verificationNote}
                onChange={(e) => setVerificationNote(e.target.value)}
                placeholder="Provide NGO Darpan ID, Trust Registration number, College affiliation, or civic track record..."
                className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
              />
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowVerifyModal(false)}
                  className="px-4 py-2 rounded-lg border border-bordercol text-xs font-semibold text-muted hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal text-white text-xs font-bold hover:bg-teal-dark"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

