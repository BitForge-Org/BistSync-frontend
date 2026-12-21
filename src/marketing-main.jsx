import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import HomePage from './routes/home/HomePage';
import './index.css';

function StaticInfoPage({ title, body }) {
  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-900 p-6">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-xs space-y-4">
        <a href="/" className="text-xs font-semibold text-teal-600 hover:underline">
          ← Back to TabCore.Tech
        </a>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <p className="text-sm text-slate-600 leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/privacy"
              element={
                <StaticInfoPage
                  title="Privacy Policy"
                  body="TabCore.Tech respects your privacy. All cafe operational data, orders, and staff records are isolated per tenant and encrypted in transit."
                />
              }
            />
            <Route
              path="/terms"
              element={
                <StaticInfoPage
                  title="Terms of Service"
                  body="TabCore.Tech POS software is provided on Cloud and Local Hub deployments under your active subscription agreement."
                />
              }
            />
            <Route
              path="/contact"
              element={
                <StaticInfoPage
                  title="Contact TabCore.Tech"
                  body="Reach out to our team for custom POS demos, pricing, and onboarding support."
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
