import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/auth";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { BottomNav } from "./components/BottomNav";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { HomePage } from "./pages/HomePage";
import { DiaryListPage } from "./pages/DiaryListPage";
import { DiaryEntryFormPage } from "./pages/DiaryEntryFormPage";
import { DiaryEntryDetailPage } from "./pages/DiaryEntryDetailPage";
import { CallHistoryPage } from "./pages/CallHistoryPage";

function AppShell() {
  const { user } = useAuth();
  const location = useLocation();
  const showNav = user && !location.pathname.startsWith("/login") && !location.pathname.startsWith("/register");

  return (
    <div className="min-h-screen bg-paper">
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
        <Route path="/diary" element={<ProtectedRoute><DiaryListPage /></ProtectedRoute>} />
        <Route path="/diary/new" element={<ProtectedRoute><DiaryEntryFormPage /></ProtectedRoute>} />
        <Route path="/diary/:id" element={<ProtectedRoute><DiaryEntryDetailPage /></ProtectedRoute>} />
        <Route path="/calls" element={<ProtectedRoute><CallHistoryPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {showNav && <BottomNav />}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

export default App;
