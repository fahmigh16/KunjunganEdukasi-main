import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { FeedbackProvider } from './context/FeedbackContext';
import Navbar from './components/Navbar';
import SmoothScroll from './components/SmoothScroll';
import ProtectedRoute from './components/ProtectedRoute';

// Pages (Home eagerly loaded, secondary & dashboard pages code-split)
import Home from './pages/Home';
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const StaffLogin = lazy(() => import('./pages/StaffLogin'));
const UserDashboard = lazy(() => import('./pages/UserDashboard'));
const UserProfile = lazy(() => import('./pages/UserProfile'));
const BookingWizard = lazy(() => import('./pages/BookingWizard'));
const PaymentPage = lazy(() => import('./pages/PaymentPage'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const KeuanganDashboard = lazy(() => import('./pages/keuangan/KeuanganDashboard'));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm font-medium">
    Memuat halaman...
  </div>
);

function App() {
  return (
    <AuthProvider>
      <FeedbackProvider>
        <Router>
        <SmoothScroll />
        <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 font-sans">
          <Navbar />
          <main className="flex-grow">
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/staff/login" element={<StaffLogin />} />

              {/* Protected User Routes (Pengunjung Only) */}
              <Route 
                path="/dashboard" 
                element={
                  <ProtectedRoute allowedRoles={['user']}>
                    <UserDashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/profile" 
                element={
                  <ProtectedRoute allowedRoles={['user']}>
                    <UserProfile />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/my-bookings" 
                element={<Navigate to="/dashboard" replace />} 
              />
              <Route 
                path="/booking" 
                element={
                  <ProtectedRoute allowedRoles={['user']}>
                    <BookingWizard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/booking/:bookingId/payment" 
                element={
                  <ProtectedRoute allowedRoles={['user']}>
                    <PaymentPage />
                  </ProtectedRoute>
                } 
              />

              {/* Protected Admin Routes (Admin Only) */}
              <Route 
                path="/admin/*" 
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                } 
              />

              {/* Protected Keuangan & Pimpinan Routes */}
              <Route 
                path="/keuangan/*" 
                element={
                  <ProtectedRoute allowedRoles={['keuangan', 'pimpinan', 'admin']}>
                    <KeuanganDashboard />
                  </ProtectedRoute>
                } 
              />

              {/* Backward compatibility: redirect /pimpinan/* to /keuangan */}
              <Route 
                path="/pimpinan/*" 
                element={<Navigate to="/keuangan" replace />} 
              />

              {/* Fallback Catch-All Route */}
              <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </main>
        </div>
        </Router>
      </FeedbackProvider>
    </AuthProvider>
  );
}

export default App;
