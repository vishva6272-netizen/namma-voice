import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, Key, Mail, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { authApi } from '../services/api';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await authApi.login({ email, password });
      login(res.access_token, {
        id: res.user_id,
        email: res.email,
        full_name: res.full_name,
        role: res.role,
        is_active: true,
        created_at: new Date().toISOString(),
      });

      // Role specific redirect or original intended URL
      const searchParams = new URLSearchParams(location.search);
      const redirectUrl = searchParams.get('redirect');

      if (redirectUrl) {
        navigate(redirectUrl);
      } else if (res.role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else if (res.role === 'MODERATOR') {
        navigate('/admin/moderation');
      } else if (res.role === 'PARTNER') {
        navigate('/partner/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const setDemoAccount = (demEmail: string, demPass: string) => {
    setEmail(demEmail);
    setPassword(demPass);
    setError(null);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-bordercol shadow-md p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-forest text-white mx-auto flex items-center justify-center font-bold text-lg shadow-sm">
            NV
          </div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">Sign In to NAMMA VOICE</h1>
          <p className="text-xs text-muted">Access your citizen reports, partner collaborations, and community action.</p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center">
            <ShieldAlert className="w-4 h-4 mr-2 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-navy mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted absolute left-3 top-3 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-navy">Password</label>
              <Link to="/forgot-password" className="text-[11px] text-teal hover:underline font-medium">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Key className="w-4 h-4 text-muted absolute left-3 top-3 pointer-events-none" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-forest hover:bg-forest-light text-white font-bold text-xs shadow-sm transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            <span>{isLoading ? 'Authenticating...' : 'Sign In'}</span>
          </button>
        </form>

        {/* 1-Click Demo Accounts Selector */}
        <div className="pt-4 border-t border-bordercol/60 space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted text-center">
            Instant Demo Testing Accounts
          </p>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setDemoAccount('citizen@nammavoice.org', 'CitizenPassword123!')}
              className="p-2 rounded-lg border border-bordercol hover:border-forest hover:bg-slate-50 text-left transition-colors"
            >
              <span className="font-bold text-navy block text-[11px]">Citizen</span>
              <span className="text-[10px] text-muted">Murugan (Velachery)</span>
            </button>

            <button
              type="button"
              onClick={() => setDemoAccount('partner@nammavoice.org', 'PartnerPassword123!')}
              className="p-2 rounded-lg border border-bordercol hover:border-forest hover:bg-slate-50 text-left transition-colors"
            >
              <span className="font-bold text-navy block text-[11px]">Partner Org</span>
              <span className="text-[10px] text-muted">Kavitha (Green NGO)</span>
            </button>

            <button
              type="button"
              onClick={() => setDemoAccount('moderator@nammavoice.org', 'ModeratorPassword123!')}
              className="p-2 rounded-lg border border-bordercol hover:border-forest hover:bg-slate-50 text-left transition-colors"
            >
              <span className="font-bold text-navy block text-[11px]">Moderator</span>
              <span className="text-[10px] text-muted">Priya (Field Lead)</span>
            </button>

            <button
              type="button"
              onClick={() => setDemoAccount('admin@nammavoice.org', 'AdminPassword123!')}
              className="p-2 rounded-lg border border-bordercol hover:border-forest hover:bg-slate-50 text-left transition-colors"
            >
              <span className="font-bold text-navy block text-[11px]">Administrator</span>
              <span className="text-[10px] text-muted">Admin Selvam</span>
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-muted">
          New to NAMMA VOICE?{' '}
          <Link to="/register" className="font-bold text-teal hover:underline">
            Create an Account
          </Link>
        </div>
      </div>
    </div>
  );
};

