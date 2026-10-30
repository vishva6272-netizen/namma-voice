import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  PlusCircle,
  Globe,
  User as UserIcon,
  LogOut,
  LayoutDashboard,
  Briefcase,
  ShieldAlert,
  Settings,
  HeartHandshake
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { NotificationDropdown } from './NotificationDropdown';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
    setUserDropdownOpen(false);
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ta' : 'en');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-bordercol shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand Wordmark */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-9 h-9 rounded-xl overflow-hidden shadow-xs flex-shrink-0 group-hover:scale-105 transition-transform">
              <img src="/logo.svg" alt="NAMMA VOICE Logo" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-navy text-lg leading-tight tracking-tight flex items-center">
                NAMMA VOICE
                <span className="ml-1.5 text-xs font-semibold px-1.5 py-0.2 rounded bg-sage text-forest">
                  {language === 'ta' ? 'நம்ம குரல்' : 'தமிழ்நாடு'}
                </span>
              </span>
              <span className="text-[10px] text-muted font-medium hidden sm:block">
                {language === 'ta' ? 'நம்ம குரல், நம்ம ஊரின் மாற்றம்.' : 'Speak Up. Team Up. Make Change.'}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-5 text-sm font-medium text-navy/80">
            <Link to="/" className="hover:text-teal transition-colors">
              {t('navHome')}
            </Link>
            <Link to="/detect" className="hover:text-teal transition-colors font-semibold text-forest flex items-center space-x-1">
              <span>{t('navDetect')}</span>
            </Link>
            <Link to="/nearby" className="hover:text-teal transition-colors">
              {t('navNearby')}
            </Link>
            <Link to="/issues" className="hover:text-teal transition-colors">
              {t('navExplore')}
            </Link>
            <Link to="/hotspots" className="hover:text-teal transition-colors">
              {t('navHotspots')}
            </Link>
            <Link to="/organisations" className="hover:text-teal transition-colors">
              {t('navPartners')}
            </Link>
            <Link to="/how-it-works" className="hover:text-teal transition-colors">
              {t('navHowItWorks')}
            </Link>
          </nav>

          {/* Right Controls */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* 3-Language Selector */}
            <div className="relative inline-flex items-center rounded-lg border border-bordercol bg-white p-0.5 text-xs font-semibold text-navy shadow-2xs">
              <button
                onClick={() => setLanguage('ta')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  language === 'ta' ? 'bg-forest text-white' : 'text-navy hover:text-teal'
                }`}
                title="தமிழ் (Tamil)"
              >
                தமிழ்
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  language === 'en' ? 'bg-forest text-white' : 'text-navy hover:text-teal'
                }`}
                title="English"
              >
                EN
              </button>
              <button
                onClick={() => setLanguage('hi')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  language === 'hi' ? 'bg-forest text-white' : 'text-navy hover:text-teal'
                }`}
                title="हिन्दी (Hindi)"
              >
                हिन्दी
              </button>
            </div>

            {isAuthenticated ? (
              <>
                {/* In-app Notification Bell */}
                <NotificationDropdown />

                {/* Primary CTA Button for Citizens */}
                <Link
                  to="/my-reports/new"
                  className="hidden sm:inline-flex items-center space-x-1.5 text-xs font-semibold bg-forest text-white px-3.5 py-2 rounded-lg hover:bg-forest-light transition-all shadow-xs"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{t('navReportIssue')}</span>
                </Link>

                {/* User Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center space-x-2 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-bordercol hover:bg-slate-50 transition-colors"
                  >
                    <div className="w-6 h-6 rounded-full bg-forest text-white flex items-center justify-center text-xs font-bold">
                      {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
                    </div>
                    <span className="hidden lg:inline text-navy font-semibold">{user?.full_name}</span>
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-bordercol py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                      <div className="px-4 py-2 border-b border-bordercol/60">
                        <p className="text-xs font-bold text-navy truncate">{user?.full_name}</p>
                        <p className="text-[11px] text-muted truncate">{user?.email}</p>
                        <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sage text-forest">
                          {user?.role}
                        </span>
                      </div>

                      {/* Role Specific Routes */}
                      <Link
                        to="/dashboard"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center px-4 py-2 text-xs text-navy hover:bg-slate-50 font-medium"
                      >
                        <LayoutDashboard className="w-4 h-4 mr-2.5 text-teal" />
                        {t('navDashboard')}
                      </Link>

                      {user?.role === 'CITIZEN' && (
                        <>
                          <Link
                            to="/my-reports"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center px-4 py-2 text-xs text-navy hover:bg-slate-50 font-medium"
                          >
                            <PlusCircle className="w-4 h-4 mr-2.5 text-teal" />
                            {t('navMyReports')}
                          </Link>
                          <Link
                            to="/volunteer"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center px-4 py-2 text-xs text-navy hover:bg-slate-50 font-medium"
                          >
                            <HeartHandshake className="w-4 h-4 mr-2.5 text-teal" />
                            {t('navVolunteer')}
                          </Link>
                        </>
                      )}

                      {user?.role === 'PARTNER' && (
                        <Link
                          to="/partner/dashboard"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center px-4 py-2 text-xs text-navy hover:bg-slate-50 font-medium"
                        >
                          <Briefcase className="w-4 h-4 mr-2.5 text-teal" />
                          {t('navPartnerPortal')}
                        </Link>
                      )}

                      {(user?.role === 'MODERATOR' || user?.role === 'ADMIN') && (
                        <Link
                          to="/admin/moderation"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center px-4 py-2 text-xs text-navy hover:bg-slate-50 font-medium"
                        >
                          <ShieldAlert className="w-4 h-4 mr-2.5 text-teal" />
                          {t('navModeration')}
                        </Link>
                      )}

                      {user?.role === 'ADMIN' && (
                        <Link
                          to="/admin/dashboard"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center px-4 py-2 text-xs text-navy hover:bg-slate-50 font-medium"
                        >
                          <Settings className="w-4 h-4 mr-2.5 text-teal" />
                          {t('navAdmin')}
                        </Link>
                      )}

                      <Link
                        to="/profile"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center px-4 py-2 text-xs text-navy hover:bg-slate-50 font-medium"
                      >
                        <UserIcon className="w-4 h-4 mr-2.5 text-teal" />
                        {t('navProfile')}
                      </Link>

                      <div className="border-t border-bordercol/60 my-1" />

                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 font-semibold"
                      >
                        <LogOut className="w-4 h-4 mr-2.5" />
                        {t('navLogout')}
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="text-xs font-semibold text-navy hover:text-teal px-3 py-1.5 rounded-lg border border-bordercol hover:bg-slate-50 transition-colors"
                >
                  {t('navSignIn')}
                </Link>
                <Link
                  to="/register"
                  className="text-xs font-semibold bg-forest text-white px-3.5 py-1.5 rounded-lg hover:bg-forest-light transition-all shadow-xs"
                >
                  {t('navJoin')}
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 rounded-lg text-navy hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-bordercol bg-white px-4 py-4 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-navy hover:text-teal"
          >
            {t('navHome')}
          </Link>
          <Link
            to="/detect"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-semibold text-forest hover:text-forest-light"
          >
            {t('navDetect')}
          </Link>
          <Link
            to="/nearby"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-navy hover:text-teal"
          >
            {t('navNearby')}
          </Link>
          <Link
            to="/issues"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-navy hover:text-teal"
          >
            {t('navExplore')}
          </Link>
          <Link
            to="/hotspots"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-navy hover:text-teal"
          >
            {t('navHotspots')}
          </Link>
          <Link
            to="/organisations"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-navy hover:text-teal"
          >
            {t('navPartners')}
          </Link>
          <Link
            to="/how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-navy hover:text-teal"
          >
            {t('navHowItWorks')}
          </Link>
          <Link
            to="/about"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-navy hover:text-teal"
          >
            {t('navAbout')}
          </Link>

          {isAuthenticated && (
            <div className="pt-2 border-t border-bordercol space-y-2">
              <Link
                to="/my-reports/new"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-semibold text-forest"
              >
                + {t('navReportIssue')}
              </Link>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-medium text-navy"
              >
                {t('navDashboard')}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

