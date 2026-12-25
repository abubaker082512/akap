import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { ProtectedRoute } from './components/ProtectedRoute';
import { NotificationListener } from './components/NotificationListener';
import { InstallAppPrompt } from './components/InstallAppPrompt';
import { SplashPage } from './pages/SplashPage';

const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const SignupPage = lazy(() => import('./pages/SignupPage').then((m) => ({ default: m.SignupPage })));
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ApplyLoanPage = lazy(() =>
  import('./pages/ApplyLoanPage').then((m) => ({ default: m.ApplyLoanPage }))
);
const LoanSuccessPage = lazy(() =>
  import('./pages/LoanSuccessPage').then((m) => ({ default: m.LoanSuccessPage }))
);
const RegistrationPaymentPage = lazy(() =>
  import('./pages/RegistrationPaymentPage').then((m) => ({ default: m.RegistrationPaymentPage }))
);
const TrackLoanPage = lazy(() =>
  import('./pages/TrackLoanPage').then((m) => ({ default: m.TrackLoanPage }))
);
const CalculatorPage = lazy(() =>
  import('./pages/CalculatorPage').then((m) => ({ default: m.CalculatorPage }))
);
const WalletPage = lazy(() => import('./pages/WalletPage').then((m) => ({ default: m.WalletPage })));
const WithdrawPage = lazy(() =>
  import('./pages/WithdrawPage').then((m) => ({ default: m.WithdrawPage }))
);
const TransferPage = lazy(() =>
  import('./pages/TransferPage').then((m) => ({ default: m.TransferPage }))
);
const TransferSuccessPage = lazy(() =>
  import('./pages/TransferSuccessPage').then((m) => ({ default: m.TransferSuccessPage }))
);
const RepaymentPage = lazy(() =>
  import('./pages/RepaymentPage').then((m) => ({ default: m.RepaymentPage }))
);
const EmiPayPage = lazy(() => import('./pages/EmiPayPage').then((m) => ({ default: m.EmiPayPage })));
const ComplaintsPage = lazy(() =>
  import('./pages/ComplaintsPage').then((m) => ({ default: m.ComplaintsPage }))
);
const TrackComplaintsPage = lazy(() =>
  import('./pages/TrackComplaintsPage').then((m) => ({ default: m.TrackComplaintsPage }))
);
const ChatPage = lazy(() => import('./pages/ChatPage').then((m) => ({ default: m.ChatPage })));
const DonationsPage = lazy(() =>
  import('./pages/DonationsPage').then((m) => ({ default: m.DonationsPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const HelpCenterPage = lazy(() =>
  import('./pages/HelpCenterPage').then((m) => ({ default: m.HelpCenterPage }))
);
const InfoPage = lazy(() => import('./pages/InfoPage').then((m) => ({ default: m.InfoPage })));

function RouteFallback() {
  return (
    <div className="min-h-dvh w-full flex items-center justify-center bg-[#E8F5E9]">
      <div className="w-8 h-8 rounded-full border-[3px] border-[#0B7A3B]/20 border-t-[#0B7A3B] animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <NotificationListener />
          <InstallAppPrompt />
          <Suspense fallback={<RouteFallback />}>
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
          </Suspense>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
