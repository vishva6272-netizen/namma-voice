import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, ShieldCheck, HeartHandshake, MapPin, Users, Activity } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

export const HowItWorksPage: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-teal">Civic Methodology</span>
        <h1 className="text-4xl font-extrabold text-navy tracking-tight">{t('howTitle')}</h1>
        <p className="text-muted text-sm max-w-2xl mx-auto leading-relaxed">
          NAMMA VOICE bridges the gap between citizens observing everyday civic problems and ground organisations equipped to take action.
        </p>
      </div>

      <div className="space-y-8">
        {/* Step 1 */}
        <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-8 shadow-xs flex flex-col md:flex-row gap-6 items-start">
          <div className="w-12 h-12 rounded-xl bg-sage text-forest flex items-center justify-center font-extrabold text-lg flex-shrink-0">
            01
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-navy">{t('howStep1Title')}</h3>
            <p className="text-xs text-muted leading-relaxed">{t('howStep1Desc')}</p>
            <div className="pt-2 text-xs text-navy font-medium space-y-1">
              <p>&bull; Capture geotagged photos or landmark descriptions.</p>
              <p>&bull; Select severity: Low, Medium, High, or Urgent.</p>
              <p>&bull; Option to protect identity with anonymous public reporting.</p>
            </div>
          </div>
        </div>

        {/* Step 2 */}
        <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-8 shadow-xs flex flex-col md:flex-row gap-6 items-start">
          <div className="w-12 h-12 rounded-xl bg-teal/20 text-teal flex items-center justify-center font-extrabold text-lg flex-shrink-0">
            02
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-navy">{t('howStep2Title')}</h3>
            <p className="text-xs text-muted leading-relaxed">{t('howStep2Desc')}</p>
            <div className="pt-2 text-xs text-navy font-medium space-y-1">
              <p>&bull; Verification check eliminates spam and abusive submissions.</p>
              <p>&bull; Explainable Smart Matching evaluates proximity (25%), expertise (40%), resources (20%), and volunteer roster (10%).</p>
            </div>
          </div>
        </div>

        {/* Step 3 */}
        <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-8 shadow-xs flex flex-col md:flex-row gap-6 items-start">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-extrabold text-lg flex-shrink-0">
            03
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-navy">{t('howStep3Title')}</h3>
            <p className="text-xs text-muted leading-relaxed">{t('howStep3Desc')}</p>
            <div className="pt-2 text-xs text-navy font-medium space-y-1">
              <p>&bull; Verified NGOs and college groups accept collaboration invitations.</p>
              <p>&bull; Action boards track tasks from To Do to In Progress and Completed.</p>
              <p>&bull; Resource pledges track material bags, heavy equipment, and volunteer labour.</p>
            </div>
          </div>
        </div>

        {/* Step 4 */}
        <div className="bg-white rounded-2xl border border-bordercol p-6 sm:p-8 shadow-xs flex flex-col md:flex-row gap-6 items-start">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-extrabold text-lg flex-shrink-0">
            04
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-navy">{t('howStep4Title')}</h3>
            <p className="text-xs text-muted leading-relaxed">{t('howStep4Desc')}</p>
            <div className="pt-2 text-xs text-navy font-medium space-y-1">
              <p>&bull; On-site completion evidence photos and notes are logged.</p>
              <p>&bull; Reporting citizens are alerted and submit verification feedback ratings.</p>
              <p>&bull; Resolution milestones update live public metrics automatically.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center pt-4">
        <Link
          to="/my-reports/new"
          className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-xl bg-forest text-white font-bold text-xs hover:bg-forest-light shadow-md"
        >
          <span>Report an Issue in Your Street</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};

