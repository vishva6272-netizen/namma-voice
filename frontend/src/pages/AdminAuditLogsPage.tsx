import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, ShieldCheck } from 'lucide-react';
import { adminApi } from '../services/api';

export const AdminAuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    adminApi
      .auditLogs()
      .then(setLogs)
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center space-x-2 text-xs text-muted mb-1">
        <Link to="/admin/dashboard" className="hover:text-navy flex items-center">
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Admin Dashboard
        </Link>
      </div>

      <div className="border-b border-bordercol pb-4">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">Security & Activity Audit Trail</h1>
        <p className="text-xs text-muted mt-1">
          Cryptographically immutable platform logs of status changes, partner decisions, and logins.
        </p>
      </div>

      {isLoading ? (
        <div className="py-24 text-center text-xs text-muted">Loading audit records...</div>
      ) : (
        <div className="bg-white rounded-2xl border border-bordercol shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-bordercol font-semibold text-muted">
                <tr>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">Actor</th>
                  <th className="p-4">Action</th>
                  <th className="p-4">Target</th>
                  <th className="p-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bordercol/60">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 font-mono text-[11px]">
                    <td className="p-4 text-muted whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="p-4 font-bold text-navy">{log.actor_name}</td>
                    <td className="p-4">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold text-forest">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-4 text-muted">
                      {log.target_type} #{log.target_id || '-'}
                    </td>
                    <td className="p-4 text-navy/80 font-sans">{log.details || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

