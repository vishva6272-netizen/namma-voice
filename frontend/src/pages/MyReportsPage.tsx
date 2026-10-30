import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
import { issuesApi } from '../services/api';
import { Issue } from '../types';
import { IssueCard } from '../components/IssueCard';
import { useAuth } from '../hooks/useAuth';

export const MyReportsPage: React.FC = () => {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    issuesApi
      .list()
      .then((all) => {
        if (user) {
          setIssues(all.filter((i: Issue) => i.citizen_id === user.id));
        }
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [user]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between border-b border-bordercol pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">My Reported Issues</h1>
          <p className="text-xs text-muted mt-1">
            Track real-time progress on problems you have reported in your locality.
          </p>
        </div>
        <Link
          to="/my-reports/new"
          className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-light flex items-center space-x-1"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Report New Issue</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="py-24 text-center text-xs text-muted">Loading your reports...</div>
      ) : issues.length === 0 ? (
        <div className="bg-white rounded-2xl border border-bordercol p-12 text-center max-w-lg mx-auto space-y-3">
          <p className="font-bold text-navy text-base">You haven't reported any civic issues yet.</p>
          <p className="text-xs text-muted">Have a damaged streetlight, pothole, or garbage dump on your street?</p>
          <div className="pt-2">
            <Link
              to="/my-reports/new"
              className="inline-flex items-center space-x-1 px-4 py-2 text-xs font-semibold rounded-lg bg-forest text-white"
            >
              <span>Report First Issue</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {issues.map((i) => (
            <IssueCard key={i.id} issue={i} />
          ))}
        </div>
      )}
    </div>
  );
};

