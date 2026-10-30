import React from 'react';
import { ShieldCheck, Heart, Sparkles, Building2 } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

export const AboutPage: React.FC = () => {
  const { language } = useLanguage();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-teal">Our Vision</span>
        <h1 className="text-4xl font-extrabold text-navy tracking-tight">About NAMMA VOICE</h1>
        <p className="text-muted text-sm max-w-2xl mx-auto leading-relaxed">
          {language === 'ta'
            ? 'நம்ம ஊரின் பிரச்சனைகளை பேசுவதோடு நிறுத்தாமல், செயலாற்றும் அமைப்புகளுடன் இணைத்து மாற்றத்தை உருவாக்குவோம்.'
            : '“Every community has a voice. NAMMA VOICE turns those voices into collaborative action.”'}
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-bordercol p-8 sm:p-10 shadow-xs space-y-6 text-xs sm:text-sm text-navy/90 leading-relaxed">
        <h2 className="text-xl font-bold text-navy">Why We Built NAMMA VOICE</h2>
        <p>
          In most cities and towns across Tamil Nadu, citizens notice localized civic challenges every single day: hazardous potholes after monsoon rain, dark stretches where children walk, overflowing bins in market zones, or broken ramps denying access to senior citizens.
        </p>
        <p>
          Historically, reporting platforms simply collected isolated complaints into black boxes. NAMMA VOICE was designed from the ground up as a <strong>collaborative partnership platform</strong> aligning with United Nations Sustainable Development Goal 17 (Partnerships for the Goals).
        </p>
        <p>
          Instead of feeling powerless, citizens can report issues transparently. Verified neighbourhood NGOs, college student volunteer groups, and local businesses can step up to coordinate solutions, record tangible resource pledges, and log ground completion evidence.
        </p>

        <div className="pt-6 border-t border-bordercol/60 space-y-4">
          <h3 className="text-base font-bold text-navy">Core Design & Ethics Principles</h3>
          <ul className="space-y-2 list-disc pl-5 text-muted text-xs">
            <li><strong>Community-first & inclusive:</strong> Built with full bilingual English and Tamil interfaces.</li>
            <li><strong>Transparent accountability:</strong> Honest status lifecycles with recorded audit histories.</li>
            <li><strong>Privacy-conscious:</strong> Citizen residential numbers are never published; optional anonymous reports.</li>
            <li><strong>Zero fake endorsements:</strong> We strictly avoid claiming government or municipal affiliations unless formally verified.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

