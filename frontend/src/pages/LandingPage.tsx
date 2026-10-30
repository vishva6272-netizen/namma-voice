import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Users,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Droplet,
  Trash2,
  Sparkles,
  TrendingUp,
  HeartHandshake,
  Camera,
  Mic,
  Layers,
  Flame
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { issuesApi, orgsApi, dashboardsApi } from '../services/api';
import { Issue, Organisation, PublicStats } from '../types';
import { IssueCard } from '../components/IssueCard';

export const LandingPage: React.FC = () => {
  const { language, t } = useLanguage();
  const [featuredIssues, setFeaturedIssues] = useState<Issue[]>([]);
  const [partners, setPartners] = useState<Organisation[]>([]);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [issuesData, orgsData, statsData] = await Promise.all([
          issuesApi.list(),
          orgsApi.list(),
          dashboardsApi.publicStats(),
        ]);
        setFeaturedIssues(issuesData.slice(0, 3));
        setPartners(orgsData.slice(0, 4));
        setStats(statsData);
      } catch (err) {
        console.error('Failed to load landing data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  return (
    <div className="space-y-20 pb-16">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-16 lg:pt-20 lg:pb-24 bg-gradient-to-b from-sage/40 via-warm to-warm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-forest/10 border border-forest/20 text-forest text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-teal" />
                <span>{language === 'ta' ? 'நம்ம குரல், நம்ம ஊரின் மாற்றம்.' : 'Civic Collaboration Platform • Tamil Nadu'}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-navy tracking-tight leading-tight">
                {t('heroHeadline')}
              </h1>

              <p className="text-lg sm:text-xl text-muted leading-relaxed max-w-2xl mx-auto lg:mx-0">
                {t('heroSubhead')}
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                <Link
                  to="/detect"
                  className="px-6 py-3.5 rounded-xl bg-forest hover:bg-forest-light text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2"
                >
                  <Camera className="w-4 h-4" />
                  <span>{language === 'ta' ? 'சாலை சேதம் கண்டறிதல்' : 'Detect Road Damage'}</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>

                <Link
                  to="/nearby"
                  className="px-6 py-3.5 rounded-xl bg-teal hover:bg-teal-dark text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2"
                >
                  <MapPin className="w-4 h-4" />
                  <span>{language === 'ta' ? 'அருகிலுள்ள பிரச்சனைகள்' : 'Nearby GIS Map'}</span>
                </Link>

                <Link
                  to="/my-reports/new"
                  className="px-6 py-3.5 rounded-xl bg-white border border-bordercol hover:border-teal text-navy font-semibold text-sm hover:bg-slate-50 transition-all flex items-center justify-center"
                >
                  <span>{t('heroCTA1')}</span>
                </Link>
              </div>

              <div className="pt-4 flex items-center justify-center lg:justify-start space-x-6 text-xs text-muted">
                <span className="flex items-center">
                  <CheckCircle2 className="w-4 h-4 text-forest mr-1.5" />
                  Free & Open for all Citizens
                </span>
                <span className="flex items-center">
                  <CheckCircle2 className="w-4 h-4 text-forest mr-1.5" />
                  Bilingual English & தமிழ்
                </span>
              </div>
            </div>

            {/* Hero Visual Card */}
            <div className="lg:col-span-5 relative">
              <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xl relative z-10 space-y-5">
                <div className="flex items-center justify-between border-b border-bordercol pb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-forest text-white flex items-center justify-center font-bold">
                      NV
                    </div>
                    <div>
                      <h4 className="font-bold text-navy text-sm">Action Corridor</h4>
                      <p className="text-xs text-muted">Chennai & Greater Tamil Nadu</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                    Live Verified
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-bordercol flex items-start space-x-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h5 className="text-xs font-bold text-navy">Pothole Hazard Identified</h5>
                      <p className="text-[11px] text-muted">Velachery MRTS Bus Bay &bull; Citizen Report</p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-teal-50/60 border border-teal-200 flex items-start space-x-3">
                    <HeartHandshake className="w-5 h-5 text-teal flex-shrink-0 mt-0.5" />
                    <div>
                      <h5 className="text-xs font-bold text-navy">Partner Matched (Score: 92%)</h5>
                      <p className="text-[11px] text-muted">Green Neighbourhood Collective + 15 Volunteers</p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start space-x-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h5 className="text-xs font-bold text-navy">Cold-Patch Road Fix Completed</h5>
                      <p className="text-[11px] text-muted">Completion evidence logged &bull; 100% Resolved</p>
                    </div>
                  </div>
                </div>

                <div className="pt-2 text-center">
                  <p className="text-[11px] text-muted font-medium">
                    {language === 'ta' ? 'குடிமக்கள் குரல் → அமைப்புகள் ஒருங்கிணைப்பு → நிலையான தீர்வு' : 'Citizen Voice → Partner Coordination → Real Civic Resolution'}
                  </p>
                </div>
              </div>

              {/* Decorative background glow */}
              <div className="absolute -inset-4 bg-gradient-to-r from-teal/20 to-sage/40 rounded-3xl blur-xl -z-10" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. REAL DATABASE IMPACT STATS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-forest text-white rounded-2xl p-8 sm:p-10 shadow-lg">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-2xl font-bold tracking-tight">Real-Time Community Impact</h2>
            <p className="text-xs text-sage/80 mt-1">Directly aggregated from verified database records across Tamil Nadu.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="border-r border-white/10 last:border-none p-2">
              <p className="text-3xl sm:text-4xl font-extrabold text-white">{stats?.total_issues ?? 0}</p>
              <p className="text-xs text-sage/90 mt-1 font-medium">{t('statsTotalIssues')}</p>
            </div>
            <div className="border-r border-white/10 last:border-none p-2">
              <p className="text-3xl sm:text-4xl font-extrabold text-teal-light">{stats?.in_progress_issues ?? 0}</p>
              <p className="text-xs text-sage/90 mt-1 font-medium">{t('statsInProgress')}</p>
            </div>
            <div className="border-r border-white/10 last:border-none p-2">
              <p className="text-3xl sm:text-4xl font-extrabold text-emerald-300">{stats?.resolved_issues ?? 0}</p>
              <p className="text-xs text-sage/90 mt-1 font-medium">{t('statsResolved')}</p>
            </div>
            <div className="p-2">
              <p className="text-3xl sm:text-4xl font-extrabold text-white">{stats?.verified_organisations ?? 0}</p>
              <p className="text-xs text-sage/90 mt-1 font-medium">{t('statsPartners')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2.5 SMART ROAD DAMAGE & GIS INNOVATIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-white to-slate-50 border border-bordercol rounded-2xl p-8 sm:p-10 shadow-xs space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-teal">Smart Infrastructure Solutions</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy">
              {language === 'ta' ? 'சாலைப் பாதுகாப்பு மற்றும் நவீன தொழில்நுட்பங்கள்' : 'Smart Road Defect Reporting & Digital GIS'}
            </h2>
            <p className="text-xs text-muted leading-relaxed">
              {language === 'ta'
                ? 'நேரடி கேமரா பகுப்பாய்வு, தமிழ் முதல் குரல் உதவி மற்றும் ஊடாடும் வரைபட தொழில்நுட்பம் மூலம் உங்கள் தெருவின் பிரச்சனைகளை உடனடியாக தெரிவிக்கலாம்.'
                : 'Combining computer-vision detection, Tamil-first voice navigation, and open interactive GIS mapping to accelerate municipal repair.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Pillar 1: Vision Model */}
            <div className="p-6 rounded-xl border border-bordercol bg-white shadow-xs hover:border-forest transition-colors space-y-3">
              <div className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-navy text-sm">
                {language === 'ta' ? 'ஸ்மார்ட் கேமரா கண்டறிதல்' : 'Smart Vision Detection'}
              </h3>
              <p className="text-xs text-muted leading-relaxed">
                {language === 'ta'
                  ? 'ஸ்மார்ட்போன் கேமரா மூலம் குழிகள், விரிசல்கள் மற்றும் உடைந்த சாலைகளை துல்லியமாக படமெடுத்து பகுப்பாய்வு செய்யலாம்.'
                  : 'Capture or upload road defects directly from your phone camera with live validation and category confirmation.'}
              </p>
              <Link to="/detect" className="inline-flex items-center text-xs font-bold text-forest hover:underline">
                <span>{language === 'ta' ? 'கண்டறியத் தொடங்கவும்' : 'Launch Detection'}</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>

            {/* Pillar 2: Voice Assistance */}
            <div className="p-6 rounded-xl border border-bordercol bg-white shadow-xs hover:border-teal transition-colors space-y-3">
              <div className="w-10 h-10 rounded-xl bg-teal/10 text-teal flex items-center justify-center">
                <Mic className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-navy text-sm">
                {language === 'ta' ? 'தமிழ்-முதல் குரல் வழிகாட்டல்' : 'Tamil-First Voice Assistant'}
              </h3>
              <p className="text-xs text-muted leading-relaxed">
                {language === 'ta'
                  ? 'எழுதத் தேவையில்லை — குரல் மூலம் பேசி புகார்களைப் பதிவு செய்து அருகிலுள்ள பிரச்சனைகளைக் கண்டறியலாம்.'
                  : 'Hands-free speech recognition and audio synthesis in Tamil, Hindi, and English designed for all literacy levels.'}
              </p>
              <Link to="/nearby" className="inline-flex items-center text-xs font-bold text-teal hover:underline">
                <span>{language === 'ta' ? 'குரல் வரைபடம் காண்க' : 'Open Voice Map'}</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>

            {/* Pillar 3: GIS Mapping */}
            <div className="p-6 rounded-xl border border-bordercol bg-white shadow-xs hover:border-navy transition-colors space-y-3">
              <div className="w-10 h-10 rounded-xl bg-navy/10 text-navy flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-navy text-sm">
                {language === 'ta' ? 'டிஜிட்டல் GIS வரைபடம் & மையங்கள்' : 'OpenStreetMap GIS & Hotspots'}
              </h3>
              <p className="text-xs text-muted leading-relaxed">
                {language === 'ta'
                  ? 'உண்மையான புவியியல் ஆயத்தொலைவுகள், அருகிலுள்ள தேடல் மற்றும் பகுப்பாய்வு வரைபடங்கள்.'
                  : 'Interactive pan/zoom GIS, precise coordinate validation, proximity radius filtering, and locality cluster analytics.'}
              </p>
              <Link to="/hotspots" className="inline-flex items-center text-xs font-bold text-navy hover:underline">
                <span>{language === 'ta' ? 'ஹாட்ஸ்பாட் பகுப்பாய்வு' : 'View Hotspots'}</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-wider text-teal">Step-by-Step Action</span>
          <h2 className="text-3xl font-bold text-navy mt-1">{t('howTitle')}</h2>
          <p className="text-muted text-sm mt-2">
            A transparent four-phase civic workflow designed for smartphone accessibility and tangible community accountability.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl border border-bordercol p-6 shadow-xs hover:border-teal transition-colors">
            <div className="w-12 h-12 rounded-xl bg-sage flex items-center justify-center text-forest font-bold mb-4">
              01
            </div>
            <h3 className="font-bold text-navy text-base mb-2">{t('howStep1Title')}</h3>
            <p className="text-muted text-xs leading-relaxed">{t('howStep1Desc')}</p>
          </div>

          <div className="bg-white rounded-xl border border-bordercol p-6 shadow-xs hover:border-teal transition-colors">
            <div className="w-12 h-12 rounded-xl bg-sage flex items-center justify-center text-forest font-bold mb-4">
              02
            </div>
            <h3 className="font-bold text-navy text-base mb-2">{t('howStep2Title')}</h3>
            <p className="text-muted text-xs leading-relaxed">{t('howStep2Desc')}</p>
          </div>

          <div className="bg-white rounded-xl border border-bordercol p-6 shadow-xs hover:border-teal transition-colors">
            <div className="w-12 h-12 rounded-xl bg-sage flex items-center justify-center text-forest font-bold mb-4">
              03
            </div>
            <h3 className="font-bold text-navy text-base mb-2">{t('howStep3Title')}</h3>
            <p className="text-muted text-xs leading-relaxed">{t('howStep3Desc')}</p>
          </div>

          <div className="bg-white rounded-xl border border-bordercol p-6 shadow-xs hover:border-teal transition-colors">
            <div className="w-12 h-12 rounded-xl bg-sage flex items-center justify-center text-forest font-bold mb-4">
              04
            </div>
            <h3 className="font-bold text-navy text-base mb-2">{t('howStep4Title')}</h3>
            <p className="text-muted text-xs leading-relaxed">{t('howStep4Desc')}</p>
          </div>
        </div>
      </section>

      {/* 4. COMMON LOCAL CHALLENGES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-50 border border-bordercol rounded-2xl p-8 sm:p-10">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl font-bold text-navy">{t('problemsTitle')}</h2>
            <p className="text-muted text-xs mt-1">{t('problemsSub')}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
            <div className="bg-white p-4 rounded-xl border border-bordercol/80 hover:shadow-xs transition-shadow">
              <AlertTriangle className="w-6 h-6 text-amber-600 mx-auto mb-2" />
              <h4 className="font-semibold text-navy text-xs">Roads & Potholes</h4>
              <p className="text-[10px] text-muted mt-1">Hazardous trenches</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-bordercol/80 hover:shadow-xs transition-shadow">
              <Lightbulb className="w-6 h-6 text-amber-500 mx-auto mb-2" />
              <h4 className="font-semibold text-navy text-xs">Streetlights</h4>
              <p className="text-[10px] text-muted mt-1">Dark lanes & poles</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-bordercol/80 hover:shadow-xs transition-shadow">
              <Trash2 className="w-6 h-6 text-rose-600 mx-auto mb-2" />
              <h4 className="font-semibold text-navy text-xs">Sanitation</h4>
              <p className="text-[10px] text-muted mt-1">Uncollected dumps</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-bordercol/80 hover:shadow-xs transition-shadow">
              <Droplet className="w-6 h-6 text-blue-600 mx-auto mb-2" />
              <h4 className="font-semibold text-navy text-xs">Water Supply</h4>
              <p className="text-[10px] text-muted mt-1">Pipeline leakages</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-bordercol/80 hover:shadow-xs transition-shadow">
              <ShieldCheck className="w-6 h-6 text-teal mx-auto mb-2" />
              <h4 className="font-semibold text-navy text-xs">Drainage</h4>
              <p className="text-[10px] text-muted mt-1">Monsoon overflow</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-bordercol/80 hover:shadow-xs transition-shadow">
              <Users className="w-6 h-6 text-purple-600 mx-auto mb-2" />
              <h4 className="font-semibold text-navy text-xs">Accessibility</h4>
              <p className="text-[10px] text-muted mt-1">Ramps & pathways</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FEATURED ISSUES FROM DATABASE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-navy">Featured Community Issues</h2>
            <p className="text-muted text-xs mt-1">Live reports currently undergoing community response in Tamil Nadu.</p>
          </div>
          <Link
            to="/issues"
            className="text-xs font-semibold text-teal hover:text-forest flex items-center"
          >
            <span>View All Issues</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        {featuredIssues.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-xl border border-bordercol text-muted text-xs">
            No issues currently reported in this database.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredIssues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        )}
      </section>

      {/* 6. VERIFIED COMMUNITY PARTNERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-navy">Community Partners</h2>
            <p className="text-muted text-xs mt-1">Verified NGOs, colleges, and volunteer collectives taking direct civic action.</p>
          </div>
          <Link
            to="/organisations"
            className="text-xs font-semibold text-teal hover:text-forest flex items-center"
          >
            <span>Explore Partner Directory</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {partners.map((org) => (
            <div key={org.id} className="bg-white rounded-xl border border-bordercol p-5 flex flex-col justify-between hover:shadow-xs transition-shadow">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sage text-forest">
                    {org.org_type}
                  </span>
                  {org.verification_status === 'VERIFIED' && (
                    <span className="flex items-center text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      <ShieldCheck className="w-3 h-3 mr-1" />
                      Verified
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-navy text-sm">{org.name}</h3>
                <p className="text-muted text-xs mt-2 line-clamp-3 leading-relaxed">{org.description}</p>
              </div>

              <div className="pt-4 mt-4 border-t border-bordercol/60 text-[11px] text-muted space-y-1">
                <div className="flex items-center truncate">
                  <MapPin className="w-3 h-3 mr-1 text-teal flex-shrink-0" />
                  <span className="truncate">{org.areas_served}</span>
                </div>
                <div className="flex items-center">
                  <Users className="w-3 h-3 mr-1 text-teal flex-shrink-0" />
                  <span>{org.volunteer_capacity} Volunteers Cap</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. SDG 17 ALIGNMENT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-navy to-navy-dark text-white rounded-2xl p-8 sm:p-12 shadow-lg">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center space-x-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-teal/30 text-teal-light border border-teal/40">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>UN SDG 17 &bull; Partnerships for the Goals</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{t('sdgTitle')}</h2>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                {t('sdgDesc')}
              </p>
              <div className="pt-2 flex flex-wrap gap-4 text-xs text-white/70">
                <span className="flex items-center">&bull; Citizen-Led Evidence</span>
                <span className="flex items-center">&bull; NGO & Youth Mobilisation</span>
                <span className="flex items-center">&bull; Open Transparency</span>
              </div>
            </div>

            <div className="lg:col-span-4 flex items-center justify-center">
              <div className="w-36 h-36 rounded-2xl bg-white/10 border border-white/20 p-4 flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-extrabold text-teal-light">SDG 17</span>
                <span className="text-[11px] font-bold text-white uppercase tracking-wider mt-1">Partnerships</span>
                <span className="text-[9px] text-white/60 mt-0.5">United Nations</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. PRIVACY & ETHICS NOTE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-sage/40 border border-sage-dark/30 rounded-xl p-5 text-center text-xs text-navy/90 max-w-3xl mx-auto">
          <p className="font-semibold text-forest">Responsible Civic Technology Commitment</p>
          <p className="mt-1 text-muted text-[11px] leading-relaxed">
            {t('privacyNote')}
          </p>
        </div>
      </section>
    </div>
  );
};

