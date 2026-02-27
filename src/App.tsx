import { Routes, Route, Navigate } from 'react-router-dom';
import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Templates from './pages/Templates';
import Subscribers from './pages/Subscribers';
import Logs from './pages/Logs';
import ContactSubmissions from './pages/ContactSubmissions';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Register from './pages/Register';
import PublicContactForm from './pages/PublicContactForm';
import DeveloperDocs from './pages/DeveloperDocs';
import Billing from './pages/Billing';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/public/contact" element={<PublicContactForm />} />
        
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="templates" element={<Templates />} />
          <Route path="subscribers" element={<Subscribers />} />
          <Route path="logs" element={<Logs />} />
          <Route path="contact" element={<ContactSubmissions />} />
          <Route path="settings" element={<Settings />} />
          <Route path="developer" element={<DeveloperDocs />} />
          <Route path="billing" element={<Billing />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
