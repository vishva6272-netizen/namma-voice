import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, ArrowLeft } from 'lucide-react';
import { adminApi } from '../services/api';
import { User, UserRole } from '../types';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const data = await adminApi.listUsers(roleFilter || undefined);
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter]);

  const handleRoleChange = async (userId: number, newRole: UserRole) => {
    if (!confirm(`Are you sure you want to change this user's role to ${newRole}?`)) return;
    try {
      await adminApi.updateUserRole(userId, newRole);
      fetchUsers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center space-x-2 text-xs text-muted mb-1">
        <Link to="/admin/dashboard" className="hover:text-navy flex items-center">
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Admin Dashboard
        </Link>
      </div>

      <div className="flex items-center justify-between border-b border-bordercol pb-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">User Account Administration</h1>
          <p className="text-xs text-muted mt-1">Manage user permissions and security roles.</p>
        </div>

        <div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="p-2 text-xs rounded-xl border border-bordercol bg-white focus:outline-none focus:ring-2 focus:ring-teal/30 font-semibold"
          >
            <option value="">All User Roles</option>
            <option value="CITIZEN">Citizens</option>
            <option value="PARTNER">Partners</option>
            <option value="MODERATOR">Moderators</option>
            <option value="ADMIN">Administrators</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center text-xs text-muted">Loading user accounts...</div>
      ) : (
        <div className="bg-white rounded-2xl border border-bordercol shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-bordercol font-semibold text-muted">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Created Date</th>
                  <th className="p-4 text-right">Assign Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bordercol/60">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="p-4 font-bold text-navy">{u.full_name}</td>
                    <td className="p-4 text-muted">{u.email}</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sage text-forest">
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="text-emerald-700 font-semibold">Active</span>
                    </td>
                    <td className="p-4 text-muted">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td className="p-4 text-right">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                        className="p-1.5 rounded-lg border border-bordercol text-[11px] bg-white font-medium"
                      >
                        <option value="CITIZEN">CITIZEN</option>
                        <option value="PARTNER">PARTNER</option>
                        <option value="MODERATOR">MODERATOR</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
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

