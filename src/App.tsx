import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { ProtectedRoute } from './components/ProtectedRoute';

import { SplashPage } from './pages/SplashPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { DashboardPage } from './pages/DashboardPage';
import { ApplyLoanPage } from './pages/ApplyLoanPage';
import { LoanSuccessPage } from './pages/LoanSuccessPage';
import { RegistrationPaymentPage } from './pages/RegistrationPaymentPage';
import { TrackLoanPage } from './pages/TrackLoanPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { WalletPage } from './pages/WalletPage';
import { WithdrawPage } from './pages/WithdrawPage';
import { TransferPage } from './pages/TransferPage';
import { TransferSuccessPage } from './pages/TransferSuccessPage';
import { RepaymentPage } from './pages/RepaymentPage';
import { EmiPayPage } from './pages/EmiPayPage';
import { ComplaintsPage } from './pages/ComplaintsPage';
import { TrackComplaintsPage } from './pages/TrackComplaintsPage';
import { ChatPage } from './pages/ChatPage';
import { DonationsPage } from './pages/DonationsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { HelpCenterPage } from './pages/HelpCenterPage';
import { InfoPage } from './pages/InfoPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<SplashPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/about" element={<InfoPage kind="about" />} />
            <Route path="/contact" element={<InfoPage kind="contact" />} />
            <Route path="/faq" element={<InfoPage kind="faq" />} />
            <Route path="/terms" element={<InfoPage kind="terms" />} />
            <Route path="/privacy-policy" element={<InfoPage kind="privacy" />} />

            {/* Authenticated customer routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/apply-loan"
              element={
                <ProtectedRoute>
                  <ApplyLoanPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/loan-success"
              element={
                <ProtectedRoute>
                  <LoanSuccessPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/registration-payment"
              element={
                <ProtectedRoute>
                  <RegistrationPaymentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payment"
              element={
                <ProtectedRoute>
                  <RegistrationPaymentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/track-loan"
              element={
                <ProtectedRoute>
                  <TrackLoanPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/calculator"
              element={
                <ProtectedRoute>
                  <CalculatorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/wallet"
              element={
                <ProtectedRoute>
                  <WalletPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/withdraw"
              element={
                <ProtectedRoute>
                  <WithdrawPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/transfer"
              element={
                <ProtectedRoute>
                  <TransferPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/transfer-success"
              element={
                <ProtectedRoute>
                  <TransferSuccessPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/repayment"
              element={
                <ProtectedRoute>
                  <RepaymentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/emi-pay"
              element={
                <ProtectedRoute>
                  <EmiPayPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/complaints"
              element={
                <ProtectedRoute>
                  <ComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/track-complaints"
              element={
                <ProtectedRoute>
                  <TrackComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chat"
              element={
                <ProtectedRoute>
                  <ChatPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/donations"
              element={
                <ProtectedRoute>
                  <DonationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/help-center"
              element={
                <ProtectedRoute>
                  <HelpCenterPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
