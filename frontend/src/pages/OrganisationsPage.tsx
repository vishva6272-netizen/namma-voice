import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Users, ShieldCheck, ExternalLink, PlusCircle } from 'lucide-react';
import { orgsApi } from '../services/api';
import { Organisation, OrgType } from '../types';
import { useAuth } from '../hooks/useAuth';

export const OrganisationsPage: React.FC = () => {
  const { user } = useAuth();
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchOrganisations = async () => {
    setIsLoading(true);
    try {
      const data = await orgsApi.list({
        org_type: selectedType || undefined,
        area: selectedArea || undefined,
        search: searchTerm || undefined,
      });
      setOrganisations(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchOrganisations, 200);
    return () => clearTimeout(timer);
  }, [searchTerm, selectedType, selectedArea]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-bordercol pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">Community Partner Directory</h1>
          <p className="text-sm text-muted mt-1">
            Discover verified NGOs, colleges, and volunteer groups responding to local community problems.
          </p>
        </div>

        {user && user.role === 'PARTNER' && (
          <Link
            to="/partner/profile"
            className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-light flex items-center space-x-1"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Manage My Organisation</span>
          </Link>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-bordercol p-4 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by organisation name or expertise..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
          />
        </div>

        <div>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-bordercol bg-white focus:outline-none focus:ring-2 focus:ring-teal/30 font-medium text-navy"
          >
            <option value="">All Organisation Types</option>
            <option value="NGO">NGOs</option>
            <option value="COLLEGE">Colleges & Universities</option>
            <option value="VOLUNTEER_GROUP">Volunteer Groups</option>
            <option value="LOCAL_BUSINESS">Local Businesses</option>
            <option value="COMMUNITY_GROUP">Community Resident Groups</option>
          </select>
        </div>

        <div>
          <input
            type="text"
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            placeholder="Filter by area served (e.g. Anna Nagar)..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
          />
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="py-24 text-center text-xs text-muted">Loading partner organisations...</div>
      ) : organisations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-bordercol p-12 text-center max-w-lg mx-auto text-xs text-muted">
          No partner organisations found matching your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {organisations.map((org) => (
            <div
              key={org.id}
              className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sage text-forest">
                    {org.org_type}
                  </span>

                  {org.verification_status === 'VERIFIED' ? (
                    <span className="flex items-center text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <ShieldCheck className="w-3 h-3 mr-1" />
                      Verified
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                      Pending Verification
                    </span>
                  )}
                </div>

                <Link to={`/organisations/${org.id}`}>
                  <h3 className="font-bold text-navy text-lg hover:text-teal transition-colors">
                    {org.name}
                  </h3>
                </Link>

                <p className="text-muted text-xs mt-2 line-clamp-3 leading-relaxed">
                  {org.description}
                </p>

                <div className="mt-4 pt-4 border-t border-bordercol/60 space-y-2 text-xs text-navy">
                  <div className="flex items-center">
                    <MapPin className="w-3.5 h-3.5 mr-1.5 text-teal flex-shrink-0" />
                    <span className="truncate text-muted">{org.areas_served}</span>
                  </div>
                  <div className="flex items-center">
                    <Users className="w-3.5 h-3.5 mr-1.5 text-teal flex-shrink-0" />
                    <span className="text-muted">{org.volunteer_capacity} Member Capacity</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-bordercol/60 flex items-center justify-between">
                <span className="text-[11px] text-teal font-semibold">
                  {org.expertise.split(',').slice(0, 2).join(', ')}
                </span>
                <Link
                  to={`/organisations/${org.id}`}
                  className="text-xs font-semibold text-forest hover:text-forest-light flex items-center"
                >
                  View Profile &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

