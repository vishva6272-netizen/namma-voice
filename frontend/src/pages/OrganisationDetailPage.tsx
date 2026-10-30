import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  MapPin,
  Mail,
  Phone,
  Globe,
  Users,
  Package,
  Layers,
  Briefcase
} from 'lucide-react';
import { orgsApi, collabApi } from '../services/api';
import { Organisation, Collaboration } from '../types';

export const OrganisationDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const orgId = Number(id);

  const [org, setOrg] = useState<Organisation | null>(null);
  const [collaborations, setCollaborations] = useState<Collaboration[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (orgId) {
      Promise.all([orgsApi.get(orgId), collabApi.list({ org_id: orgId })])
        .then(([orgData, collabsData]) => {
          setOrg(orgData);
          setCollaborations(collabsData);
        })
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
  }, [orgId]);

  if (isLoading) {
    return <div className="py-24 text-center text-xs text-muted">Loading organisation profile...</div>;
  }

  if (!org) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-navy">Organisation Not Found</h2>
        <Link to="/organisations" className="text-xs text-teal font-semibold hover:underline">
          Return to Partner Directory
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Link
        to="/organisations"
        className="inline-flex items-center text-xs font-semibold text-muted hover:text-navy"
      >
        <ArrowLeft className="w-3.5 h-3.5 mr-1" />
        Back to Organisations
      </Link>

      <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-10 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-bordercol pb-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sage text-forest">
                {org.org_type}
              </span>
              {org.verification_status === 'VERIFIED' && (
                <span className="flex items-center text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                  Verified Partner
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-tight">{org.name}</h1>
          </div>
        </div>

        <div className="prose max-w-none text-xs sm:text-sm text-navy/90 leading-relaxed">
          {org.description}
        </div>

        {/* Detailed Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-bordercol/60 text-xs">
          <div className="space-y-2">
            <div>
              <span className="font-bold text-navy block text-xs">Areas Served:</span>
              <p className="text-muted">{org.areas_served}</p>
            </div>
            <div>
              <span className="font-bold text-navy block text-xs">Core Expertise:</span>
              <p className="text-muted">{org.expertise}</p>
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <span className="font-bold text-navy block text-xs">Available Resources & Equipment:</span>
              <p className="text-muted">{org.available_resources}</p>
            </div>
            <div>
              <span className="font-bold text-navy block text-xs">Volunteer Mobilisation Capacity:</span>
              <p className="text-muted">{org.volunteer_capacity} active personnel</p>
            </div>
          </div>
        </div>

        {/* Contact info */}
        <div className="pt-4 border-t border-bordercol/60 flex flex-wrap gap-6 text-xs text-navy font-medium">
          <span className="flex items-center">
            <Mail className="w-3.5 h-3.5 text-teal mr-1.5" />
            {org.contact_email}
          </span>
          {org.contact_phone && (
            <span className="flex items-center">
              <Phone className="w-3.5 h-3.5 text-teal mr-1.5" />
              {org.contact_phone}
            </span>
          )}
          {org.website && (
            <a
              href={org.website}
              target="_blank"
              rel="noreferrer"
              className="flex items-center text-forest hover:underline"
            >
              <Globe className="w-3.5 h-3.5 text-teal mr-1.5" />
              {org.website}
            </a>
          )}
        </div>
      </div>

      {/* Initiatives Led or Joined */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-navy flex items-center">
          <Briefcase className="w-5 h-5 text-teal mr-2" />
          Active Collaborations ({collaborations.length})
        </h2>

        {collaborations.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-xl border border-bordercol text-xs text-muted">
            This organisation has not yet joined an active collaboration initiative.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {collaborations.map((collab) => (
              <div key={collab.id} className="bg-white p-5 rounded-xl border border-bordercol shadow-2xs space-y-2">
                <h4 className="font-bold text-navy text-sm">{collab.title}</h4>
                <p className="text-xs text-muted line-clamp-2">{collab.objective}</p>
                <div className="pt-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-forest">{collab.status}</span>
                  <Link
                    to={`/partner/collaborations/${collab.id}`}
                    className="text-teal font-semibold hover:underline"
                  >
                    View Workspace &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

