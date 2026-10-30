import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2, ArrowLeft } from 'lucide-react';
import { authApi } from '../services/api';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await authApi.resetPassword({ email: email.trim() });
      setIsSubmitted(true);
    } catch (err: any) {
      setIsSubmitted(true); // Always display success message to prevent user enumeration
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white rounded-2xl border border-bordercol shadow-md p-6 sm:p-8 space-y-6">
        <Link to="/login" className="inline-flex items-center text-xs font-semibold text-muted hover:text-navy">
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Back to Login
        </Link>

        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">Reset Password</h1>
          <p className="text-xs text-muted mt-1">
            Enter your registered email address to receive secure reset instructions.
          </p>
        </div>

        {isSubmitted ? (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs space-y-2">
            <div className="flex items-center font-bold">
              <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-600" />
              <span>Reset Instructions Dispatched</span>
            </div>
            <p className="leading-relaxed">
              If your email is registered in our records, instructions have been sent. For demo accounts in local development, please sign in with the documented passwords on the login page.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-navy mb-1.5">Registered Email</label>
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

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-forest hover:bg-forest-light text-white font-bold text-xs shadow-sm disabled:opacity-50"
            >
              {isLoading ? 'Processing...' : 'Send Reset Link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

