import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Heart, ExternalLink } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

export const Footer: React.FC = () => {
  const { language, t } = useLanguage();

  return (
    <footer className="bg-navy text-white/90 border-t border-navy-light pt-12 pb-8 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg overflow-hidden bg-forest flex-shrink-0">
                <img src="/logo.svg" alt="NAMMA VOICE" className="w-full h-full object-cover" />
              </div>
              <span className="font-bold text-white text-lg tracking-tight">NAMMA VOICE</span>
            </div>
            <p className="text-xs text-white/70 leading-relaxed">
              {language === 'ta'
                ? 'நம்ம ஊரின் பிரச்சனைகளை பேசி, இணைந்து, மாற்றத்தை உருவாக்குவோம்.'
                : 'Empowering communities across Tamil Nadu to report local challenges and unite with verified partners for practical action.'}
            </p>
            <div className="pt-2">
              <span className="inline-flex items-center text-[11px] font-semibold px-2.5 py-1 rounded bg-teal/20 text-teal-light border border-teal/30">
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                UN SDG 17 &bull; Partnerships for the Goals
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-teal-light mb-3">Platform</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/issues" className="hover:text-white transition-colors">
                  {t('navExplore')}
                </Link>
              </li>
              <li>
                <Link to="/my-reports/new" className="hover:text-white transition-colors">
                  {t('navReportIssue')}
                </Link>
              </li>
              <li>
                <Link to="/organisations" className="hover:text-white transition-colors">
                  {t('navPartners')}
                </Link>
              </li>
              <li>
                <Link to="/volunteer" className="hover:text-white transition-colors">
                  {t('navVolunteer')}
                </Link>
              </li>
            </ul>
          </div>

          {/* About & Trust */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-teal-light mb-3">About & Trust</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/how-it-works" className="hover:text-white transition-colors">
                  {t('navHowItWorks')}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  {t('navAbout')}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-white transition-colors">
                  Privacy Policy & Ethics
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Terms of Community Use
                </Link>
              </li>
            </ul>
          </div>

          {/* Technical & Verification */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-teal-light mb-3">Developers & Civic Tech</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors flex items-center"
                >
                  REST API Documentation
                  <ExternalLink className="w-3 h-3 ml-1 opacity-70" />
                </a>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Demo Accounts Sign In
                </Link>
              </li>
              <li>
                <span className="text-white/50 text-[11px] block mt-2">
                  Built for Tamil Nadu Civic Hackathon demonstration & community collaboration.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Disclaimer & Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between text-xs text-white/50 space-y-4 md:space-y-0">
          <p className="max-w-xl text-[11px] leading-relaxed text-center md:text-left">
            {t('disclaimer')}
          </p>
          <div className="flex items-center space-x-1 text-[11px]">
            <span>Crafted with</span>
            <Heart className="w-3 h-3 text-rose-400 fill-current" />
            <span>for community impact in Tamil Nadu.</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

