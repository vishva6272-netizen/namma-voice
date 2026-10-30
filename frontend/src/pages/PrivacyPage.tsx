import React from 'react';
import { ShieldCheck, Lock } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="border-b border-bordercol pb-4">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">Privacy Policy & Ethics</h1>
        <p className="text-xs text-muted mt-1">Our responsible data protection commitments to Tamil Nadu citizens.</p>
      </div>

      <div className="bg-white rounded-2xl border border-bordercol p-8 shadow-xs space-y-6 text-xs sm:text-sm text-navy/90 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-navy">1. Information We Collect</h2>
          <p className="text-muted text-xs">
            We collect basic contact information (full name, email, optional phone) exclusively to verify reporting accounts, provide status alerts, and coordinate volunteer commitments.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-navy">2. Public vs Private Data Separation</h2>
          <p className="text-muted text-xs">
            Public issue pages display only generalized locality names, civic descriptions, and uploaded photos. Exact home door numbers and private phone numbers are never published on the open map. Users can also select "Anonymous Citizen" for public presentation.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-navy">3. Photo Evidence & Security</h2>
          <p className="text-muted text-xs">
            Uploaded images are scanned using server-side binary verification, stripped of hazardous executable headers, and saved with cryptographically secure random names to prevent path traversal attacks.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-navy">4. No Data Monetisation</h2>
          <p className="text-muted text-xs">
            NAMMA VOICE never sells, leases, or trades citizen reporting records to commercial advertisers or data brokers.
          </p>
        </section>
      </div>
    </div>
  );
};

