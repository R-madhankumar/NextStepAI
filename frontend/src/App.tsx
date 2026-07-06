import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ProtectedRoute } from './components/common/ProtectedRoute'
import { AppLayout } from './components/common/AppLayout'
import { AssistantWidget } from './components/common/AssistantWidget'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { OAuthCallbackPage } from './pages/OAuthCallbackPage'
import { DashboardPage } from './pages/DashboardPage'
import { CareerExplorerPage } from './pages/CareerExplorerPage'
import { ResumeAnalystPage } from './pages/ResumeAnalystPage'
import { InterviewPage } from './pages/InterviewPage'
import { RoadmapPage } from './pages/RoadmapPage'
import { CoverLetterPage } from './pages/CoverLetterPage'

const AssistantGate: React.FC = () => {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <AssistantWidget /> : null
}

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AssistantGate />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/oauth-callback" element={<OAuthCallbackPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <AppLayout><DashboardPage /></AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/career-explorer"
            element={
              <ProtectedRoute>
                <AppLayout><CareerExplorerPage /></AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/resume-analyst"
            element={
              <ProtectedRoute>
                <AppLayout><ResumeAnalystPage /></AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview"
            element={
              <ProtectedRoute>
                <AppLayout><InterviewPage /></AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/roadmap"
            element={
              <ProtectedRoute>
                <AppLayout><RoadmapPage /></AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/cover-letter"
            element={
              <ProtectedRoute>
                <AppLayout><CoverLetterPage /></AppLayout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
