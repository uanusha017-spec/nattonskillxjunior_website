import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { PublicLayout } from './components/PublicLayout.tsx';
import { SeoHeadManager } from './components/SeoHeadManager.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { CoursesPage } from './pages/CoursesPage.tsx';
import { CourseDetailPage } from './pages/CourseDetailPage.tsx';
import { AboutPage, SchoolsPage } from './pages/AboutAndSchoolsPage.tsx';
import { EventsPage } from './pages/EventsPage.tsx';
import {
  BlogDetailPage,
  BlogsPage,
  BrochurePage,
  FaqsPage,
  LegalPage,
  MediaGalleryPage,
  MigrationReportPage,
  StudentProjectsPage,
  VerifyCertificatePage,
} from './pages/ResourcesPages.tsx';
import { AdmissionPage, BookDemoPage, ContactPage } from './pages/FormsPages.tsx';
import { PlaygroundPage } from './pages/PlaygroundPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { TeacherLoginPage } from './pages/TeacherLoginPage.tsx';
import { StudentPortalPage } from './pages/StudentPortalPage.tsx';
import { ParentPortalPage } from './pages/ParentPortalPage.tsx';
import { TeacherPortalPage } from './pages/TeacherPortalPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import type { UserRole } from './types/platform.ts';

function RequireRole({
  allowed,
  redirectTo = '/login',
  children,
}: {
  allowed: UserRole[];
  redirectTo?: string;
  children: React.ReactNode;
}) {
  const { authReady, loadingProfile, account } = useAuth();

  if (!authReady || loadingProfile) {
    return (
      <div className="min-h-screen bg-[#F8FAFF] flex items-center justify-center text-sm font-medium text-[#101641]">
        Verifying your nattonskillxjunior session...
      </div>
    );
  }

  if (!account) {
    return <Navigate to={redirectTo} replace />;
  }

  if (!allowed.includes(account.role)) {
    return <Navigate to={account.role === 'teacher' ? '/portal/teacher' : '/admin'} replace />;
  }

  return <>{children}</>;
}

const ADMIN_CONSOLE_ROLES: UserRole[] = ['super_admin', 'admin'];
const TEACHER_PORTAL_ROLES: UserRole[] = ['super_admin', 'admin', 'teacher'];

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <SeoHeadManager />
          <Routes>
            {/* Public Website Routes */}
            <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
            <Route path="/about" element={<PublicLayout><AboutPage /></PublicLayout>} />
            <Route path="/courses" element={<PublicLayout><CoursesPage /></PublicLayout>} />
            <Route path="/courses/:slug" element={<PublicLayout><CourseDetailPage /></PublicLayout>} />
            <Route path="/schools" element={<PublicLayout><SchoolsPage /></PublicLayout>} />
            <Route path="/events" element={<PublicLayout><EventsPage /></PublicLayout>} />
            <Route path="/resources/blogs" element={<PublicLayout><BlogsPage /></PublicLayout>} />
            <Route path="/resources/blogs/:slug" element={<PublicLayout><BlogDetailPage /></PublicLayout>} />
            <Route path="/resources/projects" element={<PublicLayout><StudentProjectsPage /></PublicLayout>} />
            <Route path="/resources/gallery" element={<PublicLayout><MediaGalleryPage /></PublicLayout>} />
            <Route path="/resources/brochure" element={<PublicLayout><BrochurePage /></PublicLayout>} />
            <Route path="/resources/faqs" element={<PublicLayout><FaqsPage /></PublicLayout>} />
            <Route path="/verify-certificate" element={<PublicLayout><VerifyCertificatePage /></PublicLayout>} />
            <Route path="/migration-report" element={<PublicLayout><MigrationReportPage /></PublicLayout>} />
            <Route path="/legal/privacy" element={<PublicLayout><LegalPage type="privacy" /></PublicLayout>} />
            <Route path="/legal/child-safety" element={<PublicLayout><LegalPage type="child-safety" /></PublicLayout>} />
            <Route path="/legal/terms" element={<PublicLayout><LegalPage type="terms" /></PublicLayout>} />
            <Route path="/legal/cookies" element={<PublicLayout><LegalPage type="cookies" /></PublicLayout>} />
            <Route path="/contact" element={<PublicLayout><ContactPage /></PublicLayout>} />
            <Route path="/book-demo" element={<PublicLayout><BookDemoPage /></PublicLayout>} />
            <Route path="/admission" element={<PublicLayout><AdmissionPage /></PublicLayout>} />
            <Route path="/playground" element={<PublicLayout><PlaygroundPage /></PublicLayout>} />
            <Route path="/login" element={<PublicLayout><LoginPage /></PublicLayout>} />
            <Route path="/teacher-login" element={<PublicLayout><TeacherLoginPage /></PublicLayout>} />

            {/* Dedicated Teacher Portal & Admin Console Routes */}
            <Route
              path="/portal/student"
              element={
                <RequireRole allowed={ADMIN_CONSOLE_ROLES}>
                  <StudentPortalPage />
                </RequireRole>
              }
            />
            <Route
              path="/portal/parent"
              element={
                <RequireRole allowed={ADMIN_CONSOLE_ROLES}>
                  <ParentPortalPage />
                </RequireRole>
              }
            />
            <Route
              path="/portal/teacher"
              element={
                <RequireRole allowed={TEACHER_PORTAL_ROLES} redirectTo="/teacher-login">
                  <TeacherPortalPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin"
              element={
                <RequireRole allowed={ADMIN_CONSOLE_ROLES}>
                  <AdminDashboardPage />
                </RequireRole>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
