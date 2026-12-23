import { createContext, useContext, useState } from "react";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [city, setCityState] = useState(() => localStorage.getItem("cb_city") || "");
  const [reporterName, setReporterNameState] = useState(() => localStorage.getItem("cb_name") || "");
  const [role, setRoleState] = useState(() => localStorage.getItem("cb_role") || "citizen");

  const setCity = (value) => {
    setCityState(value);
    localStorage.setItem("cb_city", value);
  };
  const setReporterName = (value) => {
    setReporterNameState(value);
    localStorage.setItem("cb_name", value);
  };
  const setRole = (value) => {
    setRoleState(value);
    localStorage.setItem("cb_role", value);
  };

  return (
    <AppContext.Provider value={{ city, setCity, reporterName, setReporterName, role, setRole }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
