import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "@vector-ui";
import { AuthProvider, ProtectedRoute } from "@/auth";
import { AppShell } from "@/components/AppShell";
import { AccountPage } from "@/pages/AccountPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LandingPage } from "@/pages/LandingPage";
import { LoginPage } from "@/pages/LoginPage";
import { MatrixPage } from "@/pages/MatrixPage";
import { OutlinePage } from "@/pages/OutlinePage";
import { PricingPage } from "@/pages/PricingPage";
import { RiskDashboardPage } from "@/pages/RiskDashboardPage";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/account" element={<AccountPage />} />
          </Route>
          <Route
            path="/rfp/:id"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<RiskDashboardPage />} />
            <Route path="matrix" element={<MatrixPage />} />
            <Route path="outline" element={<OutlinePage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
