import React, { useState } from 'react';
import { User, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/api';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();

  const [bio, setBio] = useState(user?.profile?.bio || '');
  const [locality, setLocality] = useState(user?.profile?.locality || 'Chennai');
  const [languagePref, setLanguagePref] = useState(user?.profile?.preferred_language || 'en');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await authApi.updateProfile({
        bio,
        locality,
        preferred_language: languagePref,
      });
      await refreshUser();
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsChangingPassword(true);
    setPasswordError(null);
    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to change password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="border-b border-bordercol pb-4">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">Account & Profile Settings</h1>
        <p className="text-xs text-muted mt-1">Manage your identity, neighborhood preferences, and security.</p>
      </div>

      {/* Profile Details Form */}
      <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-8 shadow-xs space-y-5">
        <h3 className="font-bold text-navy text-sm flex items-center">
          <User className="w-4 h-4 text-teal mr-2" />
          Public Profile Information
        </h3>

        {profileSuccess && (
          <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs flex items-center">
            <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600" />
            <span>Profile successfully updated!</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-navy mb-1">Full Name (Read Only)</label>
            <input
              type="text"
              disabled
              value={user?.full_name || ''}
              className="w-full p-2.5 rounded-xl border border-bordercol bg-slate-100 text-muted"
            />
          </div>

          <div>
            <label className="block font-bold text-navy mb-1">Email Address</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full p-2.5 rounded-xl border border-bordercol bg-slate-100 text-muted"
            />
          </div>

          <div>
            <label className="block font-bold text-navy mb-1">Locality / Neighborhood</label>
            <input
              type="text"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="e.g. Adyar, Chennai"
              className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
            />
          </div>

          <div>
            <label className="block font-bold text-navy mb-1">Short Bio</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell other volunteers about your background or interests..."
              rows={3}
              className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSavingProfile}
              className="px-5 py-2.5 rounded-xl bg-forest text-white font-bold hover:bg-forest-light"
            >
              {isSavingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Change Password Form */}
      <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-8 shadow-xs space-y-5">
        <h3 className="font-bold text-navy text-sm flex items-center">
          <Lock className="w-4 h-4 text-teal mr-2" />
          Update Security Password
        </h3>

        {passwordSuccess && (
          <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs flex items-center">
            <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600" />
            <span>Password updated securely!</span>
          </div>
        )}

        {passwordError && (
          <div className="p-3 bg-rose-50 text-rose-800 rounded-xl text-xs flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 text-rose-600" />
            <span>{passwordError}</span>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-navy mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
            />
          </div>

          <div>
            <label className="block font-bold text-navy mb-1">New Password (Min 6 Characters)</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isChangingPassword}
              className="px-5 py-2.5 rounded-xl bg-navy text-white font-bold hover:bg-navy-light"
            >
              {isChangingPassword ? 'Updating...' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

