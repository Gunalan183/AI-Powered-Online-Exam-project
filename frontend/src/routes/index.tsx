import { Route, Routes } from 'react-router-dom'
import ProtectedRoute from '../components/ProtectedRoute'
import AppLayout from '../layouts/AppLayout'
import Landing from '../pages/Landing'
import Login from '../pages/Login'
import Register from '../pages/Register'
import ForgotPassword from '../pages/ForgotPassword'
import Unauthorized from '../pages/Unauthorized'
import DashboardRedirect from '../pages/DashboardRedirect'
import AdminDashboard from '../pages/admin/AdminDashboard'
import UserManagement from '../pages/admin/UserManagement'
import ExamManagement from '../pages/admin/ExamManagement'
import { SystemSettings } from '../pages/admin/AdminStubs'
import AIDetectionReports from '../pages/admin/AIDetectionReports'
import TrustScoreAnalytics from '../pages/admin/TrustScoreAnalytics'
import FacultyDashboard from '../pages/faculty/FacultyDashboard'
import CreateExamination from '../pages/faculty/CreateExamination'
import ManageQuestions from '../pages/faculty/ManageQuestions'
import ExamSchedule from '../pages/faculty/ExamSchedule'
import FacultyStudents from '../pages/faculty/FacultyStudents'
import LiveExamMonitoring from '../pages/faculty/LiveExamMonitoring'
import SuspiciousReports from '../pages/faculty/SuspiciousReports'
import ResultsAnalytics from '../pages/faculty/ResultsAnalytics'
import StudentDashboard from '../pages/student/StudentDashboard'
import StudentProfile from '../pages/student/StudentProfile'
import FaceRegistration from '../pages/student/FaceRegistration'
import AvailableExams from '../pages/student/AvailableExams'
import ExamInstructions from '../pages/student/ExamInstructions'
import FaceVerification from '../pages/student/FaceVerification'
import ExamInterface from '../pages/student/ExamInterface'
import ExamResults from '../pages/student/ExamResults'
import ExamHistory from '../pages/student/ExamHistory'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardRedirect />} />

          {/* Admin */}
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/students" element={<UserManagement role="student" title="Student management" />} />
            <Route path="/admin/faculty" element={<UserManagement role="faculty" title="Faculty management" />} />
            <Route path="/admin/examinations" element={<ExamManagement />} />
            <Route path="/monitoring" element={<LiveExamMonitoring />} />
            <Route path="/admin/ai-reports" element={<AIDetectionReports />} />
            <Route path="/admin/trust-analytics" element={<TrustScoreAnalytics />} />
            <Route path="/admin/settings" element={<SystemSettings />} />
          </Route>

          {/* Faculty */}
          <Route element={<ProtectedRoute roles={['faculty']} />}>
            <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
            <Route path="/faculty/exams/new" element={<CreateExamination />} />
            <Route path="/faculty/questions" element={<ManageQuestions />} />
            <Route path="/faculty/exams/:examId/questions" element={<ManageQuestions />} />
            <Route path="/faculty/schedule" element={<ExamSchedule />} />
            <Route path="/faculty/students" element={<FacultyStudents />} />
            <Route path="/monitoring/faculty" element={<LiveExamMonitoring />} />
            <Route path="/faculty/reports" element={<SuspiciousReports />} />
            <Route path="/faculty/results" element={<ResultsAnalytics />} />
          </Route>

          {/* Student */}
          <Route element={<ProtectedRoute roles={['student']} />}>
            <Route path="/student/dashboard" element={<StudentDashboard />} />
            <Route path="/student/profile" element={<StudentProfile />} />
            <Route path="/student/face-registration" element={<FaceRegistration />} />
            <Route path="/student/exams" element={<AvailableExams />} />
            <Route path="/student/exams/:examId/instructions" element={<ExamInstructions />} />
            <Route path="/student/exams/:examId/verify" element={<FaceVerification />} />
            <Route path="/student/exams/:examId/take" element={<ExamInterface />} />
            <Route path="/student/results" element={<ExamResults />} />
            <Route path="/student/history" element={<ExamHistory />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<DashboardRedirect />} />
    </Routes>
  )
}
