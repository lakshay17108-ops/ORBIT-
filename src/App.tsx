import { Navigate, Route, Routes } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import ProjectsPage from './pages/ProjectsPage';
import { AppProvider, useApp } from './context/AppContext';

function AppRoutes() {
  const { ready, state } = useApp();

  if (!ready) {
    return <div className="min-h-screen bg-slate-50" />;
  }

  const home = state.currentUser ? '/dashboard' : '/login';

  return (
    <Routes>
      <Route path="/" element={<Navigate to={home} replace />} />
      <Route
        path="/login"
        element={state.currentUser ? <Navigate to="/dashboard" replace /> : <AuthPage />}
      />
      <Route
        path="/dashboard"
        element={state.currentUser ? <ProjectsPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/projects"
        element={state.currentUser ? <ProjectsPage /> : <Navigate to="/login" replace />}
      />
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
}
