import React from 'react';

export const TermsPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="border-b border-bordercol pb-4">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">Terms of Community Collaboration</h1>
        <p className="text-xs text-muted mt-1">Community conduct standards and platform limitations.</p>
      </div>

      <div className="bg-white rounded-2xl border border-bordercol p-8 shadow-xs space-y-6 text-xs sm:text-sm text-navy/90 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-navy">1. Responsible Reporting Conduct</h2>
          <p className="text-muted text-xs">
            Users must report actual, genuine civic issues in good faith. Submitting fictitious hazards, defaming individuals, or uploading obscene material will lead to immediate account termination.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-navy">2. Independent Civic Initiative Disclaimer</h2>
          <p className="text-muted text-xs">
            NAMMA VOICE is an independent platform built to foster partnerships between citizens and civil society organisations. We do not claim official municipal authority, nor do we act as emergency services. In case of life-threatening emergencies, citizens must directly contact official emergency hotlines (112 / 100).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-navy">3. Volunteer Safety & Protocol</h2>
          <p className="text-muted text-xs">
            Volunteering on field initiatives is strictly voluntary. Partner organisations are responsible for briefing safety protocols and providing necessary protective gear.
          </p>
        </section>
      </div>
    </div>
  );
};

