import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import LoadingScreen from './components/LoadingScreen';

// Auth Pages (Eagerly loaded for instantaneous first paint on public login/register/reset paths)
import Login from './pages/auth/Login';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import StudentRegister from './pages/auth/StudentRegister';
import TeacherRegister from './pages/auth/TeacherRegister';

// Layout & Protection (Eagerly loaded as they form the application container frame)
import Layout from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RoleGuard } from './components/RoleGuard';

// Dashboards (Lazily loaded & code-split)
const StudentDashboard = lazy(() => import('./pages/dashboards/StudentDashboard'));
const TeacherDashboard = lazy(() => import('./pages/dashboards/TeacherDashboard'));
const AdminDashboard = lazy(() => import('./pages/dashboards/AdminDashboard'));

// Phase 2 Features (Lazily loaded & code-split)
const AnnouncementList = lazy(() => import('./pages/announcements/AnnouncementList'));
const AnnouncementForm = lazy(() => import('./pages/announcements/AnnouncementForm'));
const TimetableView = lazy(() => import('./pages/timetable/TimetableView'));
const TimetableEditor = lazy(() => import('./pages/timetable/TimetableEditor'));
const HomeworkList = lazy(() => import('./pages/homework/HomeworkList'));
const HomeworkForm = lazy(() => import('./pages/homework/HomeworkForm'));
const AttendanceView = lazy(() => import('./pages/attendance/AttendanceView'));
const AttendanceMarker = lazy(() => import('./pages/attendance/AttendanceMarker'));
const ResultView = lazy(() => import('./pages/results/ResultView'));
const MarksEntry = lazy(() => import('./pages/results/MarksEntry'));
const EventCalendar = lazy(() => import('./pages/calendar/EventCalendar'));
const Debug = lazy(() => import('./pages/Debug'));

// Phase 3 Features (Lazily loaded & code-split)
const ParentMessages = lazy(() => import('./pages/messages/ParentMessages'));
const ResourceLibrary = lazy(() => import('./pages/resources/ResourceLibrary'));
const UploadResource = lazy(() => import('./pages/resources/UploadResource'));
const UserProfile = lazy(() => import('./pages/profile/UserProfile'));
import { NotificationProvider } from './context/NotificationContext';

// Phase 4 Features (Lazily loaded & code-split)
const FeeDashboard = lazy(() => import('./pages/fees/FeeDashboard'));
const MyFees = lazy(() => import('./pages/fees/MyFees'));
const ExamList = lazy(() => import('./pages/exams/ExamList'));
const ExamBuilder = lazy(() => import('./pages/exams/ExamBuilder'));
const ExamTaker = lazy(() => import('./pages/exams/ExamTaker'));
const ExamResults = lazy(() => import('./pages/exams/ExamResults'));

// Phase 5 Features (Lazily loaded & code-split)
const AcademicConfig = lazy(() => import('./pages/admin/AcademicConfig'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const UserDirectory = lazy(() => import('./pages/admin/UserDirectory'));
const RegistrationRequests = lazy(() => import('./pages/admin/RegistrationRequests'));
const MyClass = lazy(() => import('./pages/teacher/MyClass'));

// Dashboard Redirect Component
const DashboardRedirect = () => {
  const { userRole, loading } = useAuth();

  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;

  switch (userRole) {
    case 'student':
      return <Navigate to="/dashboard/student" replace />;
    case 'teacher':
      return <Navigate to="/dashboard/teacher" replace />;
    case 'admin':
      return <Navigate to="/dashboard/admin" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};

const App = () => {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
          <Suspense fallback={<LoadingScreen />}>
            <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/debug" element={<Debug />} />
            <Route path="/register/student" element={<StudentRegister />} />
            <Route path="/register/teacher" element={<TeacherRegister />} />
            
            {/* Root Redirect */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* Protected Routes Wrapper */}
            <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route path="/dashboard" element={<DashboardRedirect />} />
              
              <Route 
                path="/dashboard/student" 
                element={
                  <RoleGuard allowedRoles={['student']}>
                    <StudentDashboard />
                  </RoleGuard>
                } 
              />
              
              <Route 
                path="/dashboard/teacher" 
                element={
                  <RoleGuard allowedRoles={['teacher']}>
                    <TeacherDashboard />
                  </RoleGuard>
                } 
              />
              

              
              <Route 
                path="/dashboard/admin" 
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <AdminDashboard />
                  </RoleGuard>
                } 
              />
              
              {/* Phase 2 Routes */}
              <Route path="/announcements" element={<AnnouncementList />} />
              <Route path="/announcements/new" element={<RoleGuard allowedRoles={['admin', 'teacher']}><AnnouncementForm /></RoleGuard>} />
              
              <Route path="/timetable" element={<TimetableView />} />
              <Route path="/timetable/edit" element={<RoleGuard allowedRoles={['admin']}><TimetableEditor /></RoleGuard>} />
              
              <Route path="/homework" element={<HomeworkList />} />
              <Route path="/homework/new" element={<RoleGuard allowedRoles={['admin', 'teacher']}><HomeworkForm /></RoleGuard>} />
              
              <Route path="/attendance" element={<RoleGuard allowedRoles={['student']}><AttendanceView /></RoleGuard>} />
              <Route path="/attendance/mark" element={<RoleGuard allowedRoles={['admin', 'teacher']}><AttendanceMarker /></RoleGuard>} />
              
              <Route path="/results" element={<RoleGuard allowedRoles={['student']}><ResultView /></RoleGuard>} />
              <Route path="/results/enter" element={<RoleGuard allowedRoles={['admin', 'teacher']}><MarksEntry /></RoleGuard>} />
              
              <Route path="/calendar" element={<EventCalendar />} />

              {/* Phase 3 Routes */}
              <Route path="/messages" element={<ParentMessages />} />
              <Route path="/resources" element={<ResourceLibrary />} />
              <Route path="/resources/upload" element={<RoleGuard allowedRoles={['admin', 'teacher']}><UploadResource /></RoleGuard>} />
              <Route path="/profile" element={<UserProfile />} />

              {/* Phase 4 Routes */}
              <Route path="/fees" element={<RoleGuard allowedRoles={['student']}><MyFees /></RoleGuard>} />
              <Route path="/fees/manage" element={<RoleGuard allowedRoles={['admin', 'teacher']}><FeeDashboard /></RoleGuard>} />
              
              <Route path="/exams" element={<ExamList />} />
              <Route path="/exams/new" element={<RoleGuard allowedRoles={['admin', 'teacher']}><ExamBuilder /></RoleGuard>} />
              <Route path="/exams/:id/take" element={<RoleGuard allowedRoles={['student']}><ExamTaker /></RoleGuard>} />
              <Route path="/exams/:id/results" element={<RoleGuard allowedRoles={['admin', 'teacher']}><ExamResults /></RoleGuard>} />

              {/* Phase 5 Routes */}
              <Route path="/admin/config" element={<RoleGuard allowedRoles={['admin']}><AcademicConfig /></RoleGuard>} />
              <Route path="/admin/users" element={<RoleGuard allowedRoles={['admin']}><UserDirectory /></RoleGuard>} />
              <Route path="/admin/settings" element={<RoleGuard allowedRoles={['admin']}><AdminSettings /></RoleGuard>} />
              <Route path="/registrations" element={<RoleGuard allowedRoles={['admin', 'teacher']}><RegistrationRequests /></RoleGuard>} />
              <Route path="/my-class" element={<RoleGuard allowedRoles={['teacher']}><MyClass /></RoleGuard>} />

              {/* Catch-all for protected routes (e.g., placeholder for other pages) */}
              <Route path="*" element={<div className="p-6">Feature coming in next phases.</div>} />
            </Route>
            </Routes>
          </Suspense>
        </Router>
      </NotificationProvider>
    </AuthProvider>
  );
};

export default App;
