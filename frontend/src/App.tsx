import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login } from './pages/Login';
import { MainLayout, LoginLayout } from './components/Layout';
import { Overview } from './pages/Overview';
import { Conversations } from './pages/Conversations';
import { Customers } from './pages/Customers';
import { Orders } from './pages/Orders';
import { Tickets } from './pages/Tickets';
import { KnowledgeBase } from './pages/KnowledgeBase';
import { Escalations } from './pages/Escalations';
import { ModelConfig } from './pages/ModelConfig';
import { RBACUsers } from './pages/RBACUsers';
import { AuditLog } from './pages/AuditLog';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';
import './index.css';

function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { isAuthenticated, isLoading, hasRole } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-voxera-navy flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-voxera-blue" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !hasRole(roles)) {
    return (
      <div className="min-h-screen bg-voxera-navy flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-white mb-2">Access Denied</h2>
          <p className="text-voxera-blue-light">You don't have permission to access this page.</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-voxera-navy flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-voxera-blue" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginLayout>
              <Login />
            </LoginLayout>
          </PublicRoute>
        }
      />

      {/* Protected dashboard routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={
            <ProtectedRoute roles={['admin', 'operator', 'viewer']}>
              <Overview />
            </ProtectedRoute>
          }
        />
        <Route
          path="conversations"
          element={
            <ProtectedRoute roles={['admin', 'operator']}>
              <Conversations />
            </ProtectedRoute>
          }
        />
        <Route
          path="customers"
          element={
            <ProtectedRoute roles={['admin', 'operator', 'viewer']}>
              <Customers />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders"
          element={
            <ProtectedRoute roles={['admin', 'operator', 'viewer']}>
              <Orders />
            </ProtectedRoute>
          }
        />
        <Route
          path="tickets"
          element={
            <ProtectedRoute roles={['admin', 'operator']}>
              <Tickets />
            </ProtectedRoute>
          }
        />
        <Route
          path="knowledge"
          element={
            <ProtectedRoute roles={['admin', 'operator', 'viewer']}>
              <KnowledgeBase />
            </ProtectedRoute>
          }
        />
        <Route
          path="escalations"
          element={
            <ProtectedRoute roles={['admin', 'operator']}>
              <Escalations />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings/model"
          element={
            <ProtectedRoute roles={['admin']}>
              <ModelConfig />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings/users"
          element={
            <ProtectedRoute roles={['admin']}>
              <RBACUsers />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedRoute roles={['admin', 'operator', 'viewer']}>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="audit"
          element={
            <ProtectedRoute roles={['admin']}>
              <AuditLog />
            </ProtectedRoute>
          }
        />
        <Route
          path="analytics"
          element={
            <ProtectedRoute roles={['admin', 'operator']}>
              <Analytics />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Redirect root to dashboard or login */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Navigate to="/dashboard" replace />
          </ProtectedRoute>
        }
      />

      {/* Catch-all redirect to login */}
      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;