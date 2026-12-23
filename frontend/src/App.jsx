import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import Navbar from "./components/Navbar";
import CityPickerModal from "./components/CityPickerModal";
import ChatBubble from "./components/ChatBubble";
import Home from "./pages/citizen/Home";
import ReportForm from "./pages/citizen/ReportForm";
import MyReports from "./pages/citizen/MyReports";
import DemandInfra from "./pages/citizen/DemandInfra";
import BookVan from "./pages/citizen/BookVan";
import Dashboard from "./pages/municipal/Dashboard";

function AppShell() {
  const location = useLocation();
  const isMunicipal = location.pathname.startsWith("/municipal");

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <CityPickerModal />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/report/:type" element={<ReportForm />} />
        <Route path="/my-reports" element={<MyReports />} />
        <Route path="/infra" element={<DemandInfra />} />
        <Route path="/van" element={<BookVan />} />
        <Route path="/municipal" element={<Dashboard />} />
      </Routes>
      {/* AI assistant is citizen-side only — not shown on the municipal dashboard */}
      {!isMunicipal && <ChatBubble />}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AppProvider>
  );
}
