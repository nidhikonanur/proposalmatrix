import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "@vector-ui";
import { AppShell } from "@/components/AppShell";
import { DashboardPage } from "@/pages/DashboardPage";
import { LandingPage } from "@/pages/LandingPage";
import { MatrixPage } from "@/pages/MatrixPage";
import { OutlinePage } from "@/pages/OutlinePage";
import { RiskDashboardPage } from "@/pages/RiskDashboardPage";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
        </Route>
        <Route path="/rfp/:id" element={<AppShell />}>
          <Route path="dashboard" element={<RiskDashboardPage />} />
          <Route path="matrix" element={<MatrixPage />} />
          <Route path="outline" element={<OutlinePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
