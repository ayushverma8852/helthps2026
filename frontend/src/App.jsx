import React, { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminShell, AppShell, PublicLayout } from './components/Layouts.jsx';
import { AdminRoute, ProtectedRoute } from './components/ProtectedRoute.jsx';
import { PageSkeleton } from './components/UI.jsx';

// Keep landing page eager for fast first paint; lazy-load all other routes
import LandingPage from './pages/public/LandingPage.jsx';

const AboutPage = lazy(() => import('./pages/public/AboutPage.jsx'));
const LoginPage = lazy(() => import('./pages/public/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/public/RegisterPage.jsx'));

const PatientDashboard = lazy(() => import('./pages/patient/PatientDashboard.jsx'));
const AssistantPage = lazy(() => import('./pages/patient/AssistantPage.jsx'));
const CostEstimatorPage = lazy(() => import('./pages/patient/CostEstimatorPage.jsx'));
const HospitalDiscoveryPage = lazy(() => import('./pages/patient/HospitalDiscoveryPage.jsx'));
const DoctorDiscoveryPage = lazy(() => import('./pages/patient/DoctorDiscoveryPage.jsx'));
const HospitalComparisonPage = lazy(() => import('./pages/patient/HospitalComparisonPage.jsx'));
const PlannerPage = lazy(() => import('./pages/patient/PlannerPage.jsx'));
const ReportSummarizerPage = lazy(() => import('./pages/patient/ReportSummarizerPage.jsx'));
const ProfilePage = lazy(() => import('./pages/patient/ProfilePage.jsx'));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage.jsx'));
const AdminHospitalsPage = lazy(() => import('./pages/admin/AdminHospitalsPage.jsx'));
const AdminDoctorsPage = lazy(() => import('./pages/admin/AdminDoctorsPage.jsx'));
const AdminTreatmentsPage = lazy(() => import('./pages/admin/AdminTreatmentsPage.jsx'));
const AdminCostsPage = lazy(() => import('./pages/admin/AdminCostsPage.jsx'));
const AdminActivityPage = lazy(() => import('./pages/admin/AdminActivityPage.jsx'));

export default function App() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Routes>
        {/* Public pages */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/login" element={<LoginPage adminMode />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Discovery, Estimator, Comparison accessible inside clean app shell (public read-only APIs) */}
        <Route element={<AppShell />}>
          <Route path="/hospitals" element={<HospitalDiscoveryPage />} />
          <Route path="/doctors" element={<DoctorDiscoveryPage />} />
          <Route path="/cost-estimator" element={<CostEstimatorPage />} />
          <Route path="/compare" element={<HospitalComparisonPage />} />

          {/* Protected patient routes */}
          <Route path="/dashboard" element={<ProtectedRoute><PatientDashboard /></ProtectedRoute>} />
          <Route path="/assistant" element={<ProtectedRoute><AssistantPage /></ProtectedRoute>} />
          <Route path="/planner" element={<ProtectedRoute><PlannerPage /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute><ReportSummarizerPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        </Route>

        {/* Role-protected Admin Suite */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminShell />
            </AdminRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="hospitals" element={<AdminHospitalsPage />} />
          <Route path="doctors" element={<AdminDoctorsPage />} />
          <Route path="treatments" element={<AdminTreatmentsPage />} />
          <Route path="costs" element={<AdminCostsPage />} />
          <Route path="activity" element={<AdminActivityPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
