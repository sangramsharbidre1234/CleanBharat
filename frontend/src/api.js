import axios from "axios";

// In local dev, VITE_API_URL is unset and Vite's proxy forwards /api and
// /uploads to the backend (see vite.config.js). In production, set
// VITE_API_URL to the deployed backend's full URL (e.g. on Vercel) since
// frontend and backend live on different domains once deployed.
export const API_BASE = import.meta.env.VITE_API_URL || "";

const client = axios.create({ baseURL: API_BASE });

// Report/upload photo paths come back from the backend as relative paths
// (e.g. "/uploads/xxx.jpg"). Use this wherever you render one as an <img src>
// so it resolves correctly whether running locally (proxy) or deployed
// (separate domain).
export const resolveUpload = (path) => {
  if (!path) return path;
  return path.startsWith("http") ? path : `${API_BASE}${path}`;
};

// ---- Reports ----
export const createReport = (formData) =>
  client.post("/api/reports", formData, { headers: { "Content-Type": "multipart/form-data" } }).then(r => r.data);

export const listReports = (params = {}) =>
  client.get("/api/reports", { params }).then(r => r.data);

export const getReport = (id) =>
  client.get(`/api/reports/${id}`).then(r => r.data);

export const updateReport = (id, formData) =>
  client.patch(`/api/reports/${id}`, formData, { headers: { "Content-Type": "multipart/form-data" } }).then(r => r.data);

export const fileFormalComplaint = (id) =>
  client.post(`/api/reports/${id}/formal-complaint`).then(r => r.data);

// ---- Infra demands ----
export const createInfraDemand = (formData) =>
  client.post("/api/infra-demands", formData, { headers: { "Content-Type": "multipart/form-data" } }).then(r => r.data);

export const listInfraDemands = (params = {}) =>
  client.get("/api/infra-demands", { params }).then(r => r.data);

export const upvoteInfraDemand = (id, voterName) => {
  const fd = new FormData();
  fd.append("voter_name", voterName);
  return client.post(`/api/infra-demands/${id}/upvote`, fd).then(r => r.data);
};

export const updateInfraDemand = (id, status) => {
  const fd = new FormData();
  fd.append("status", status);
  return client.patch(`/api/infra-demands/${id}`, fd).then(r => r.data);
};

// ---- Van bookings ----
export const createVanBooking = (formData) =>
  client.post("/api/van-bookings", formData, { headers: { "Content-Type": "multipart/form-data" } }).then(r => r.data);

export const listVanBookings = (params = {}) =>
  client.get("/api/van-bookings", { params }).then(r => r.data);

export const updateVanBooking = (id, status) => {
  const fd = new FormData();
  fd.append("status", status);
  return client.patch(`/api/van-bookings/${id}`, fd).then(r => r.data);
};

// ---- Cities / education content ----
export const listCities = () => client.get("/api/cities").then(r => r.data);
export const getCityData = (city) => client.get(`/api/cities/${city}`).then(r => r.data);
export const getEducationContent = () => client.get("/api/education").then(r => r.data);

// ---- Stats ----
export const getStats = (city) => client.get("/api/stats", { params: city ? { city } : {} }).then(r => r.data);

// ---- AQI ----
export const getAqi = (city) => client.get("/api/aqi", { params: { city } }).then(r => r.data);

export default client;
