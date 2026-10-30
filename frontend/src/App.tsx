import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { LanguageProvider } from './hooks/useLanguage';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';

// Public Pages
import { LandingPage } from './pages/LandingPage';
import { SmartDetectionPage } from './pages/SmartDetectionPage';
import { NearbyProblemsPage } from './pages/NearbyProblemsPage';
import { DamageHotspotsPage } from './pages/DamageHotspotsPage';
import { ExploreIssuesPage } from './pages/ExploreIssuesPage';
import { IssueDetailPage } from './pages/IssueDetailPage';
import { ReportIssuePage } from './pages/ReportIssuePage';
import { OrganisationsPage } from './pages/OrganisationsPage';
import { OrganisationDetailPage } from './pages/OrganisationDetailPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { AboutPage } from './pages/AboutPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { VolunteerPage } from './pages/VolunteerPage';

// Citizen Pages
import { CitizenDashboard } from './pages/CitizenDashboard';
import { MyReportsPage } from './pages/MyReportsPage';
import { ProfilePage } from './pages/ProfilePage';

// Partner Pages
import { PartnerDashboard } from './pages/PartnerDashboard';
import { PartnerCollaborationsPage } from './pages/PartnerCollaborationsPage';
import { CollaborationWorkspacePage } from './pages/CollaborationWorkspacePage';
import { PartnerInvitationsPage } from './pages/PartnerInvitationsPage';
import { PartnerProfilePage } from './pages/PartnerProfilePage';

// Admin & Moderation Pages
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminVerificationsPage } from './pages/AdminVerificationsPage';
import { AdminModerationPage } from './pages/AdminModerationPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AdminAuditLogsPage } from './pages/AdminAuditLogsPage';

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col bg-warm text-navy">
            <Navbar />
            <main className="flex-1">
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/detect" element={<SmartDetectionPage />} />
                <Route path="/nearby" element={<NearbyProblemsPage />} />
                <Route path="/hotspots" element={<DamageHotspotsPage />} />
                <Route path="/issues" element={<ExploreIssuesPage />} />
                <Route path="/issues/:id" element={<IssueDetailPage />} />
                <Route path="/organisations" element={<OrganisationsPage />} />
                <Route path="/organisations/:id" element={<OrganisationDetailPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/volunteer" element={<VolunteerPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                {/* Citizen Routes */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <CitizenDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-reports"
                  element={
                    <ProtectedRoute>
                      <MyReportsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-reports/new"
                  element={
                    <ProtectedRoute>
                      <ReportIssuePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />

                {/* Partner Routes */}
                <Route
                  path="/partner/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['PARTNER', 'ADMIN']}>
                      <PartnerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/partner/profile"
                  element={
                    <ProtectedRoute allowedRoles={['PARTNER', 'ADMIN']}>
                      <PartnerProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/partner/collaborations"
                  element={
                    <ProtectedRoute allowedRoles={['PARTNER', 'ADMIN']}>
                      <PartnerCollaborationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/partner/collaborations/:id"
                  element={
                    <ProtectedRoute>
                      <CollaborationWorkspacePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/partner/invitations"
                  element={
                    <ProtectedRoute allowedRoles={['PARTNER', 'ADMIN']}>
                      <PartnerInvitationsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Administrative & Moderation Routes */}
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/verifications"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminVerificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/moderation"
                  element={
                    <ProtectedRoute allowedRoles={['MODERATOR', 'ADMIN']}>
                      <AdminModerationPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminUsersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/audit-logs"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminAuditLogsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;

