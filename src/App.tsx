import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { analytics } from "@/lib/analytics";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import FloatingConsultButton from "@/components/site/FloatingConsultButton";
import MobileBottomNav from "@/components/site/MobileBottomNav";
import DoctorApprovalWatcher from "@/components/DoctorApprovalWatcher";
import ConsultJoinWatcher from "@/components/ConsultJoinWatcher";
import Index from "./pages/Index.tsx";
import Auth from "./pages/Auth.tsx";
import ResetPassword from "./pages/ResetPassword.tsx";
import Onboarding from "./pages/Onboarding.tsx";
import Doctor from "./pages/Doctor.tsx";
import Patient from "./pages/Patient.tsx";
import Admin from "./pages/Admin.tsx";
import DoctorPublic from "./pages/DoctorPublic.tsx";
import LegacyDoctorRedirect from "./pages/LegacyDoctorRedirect.tsx";
import BrowseDoctors from "./pages/BrowseDoctors.tsx";
import DoctorsNearMe from "./pages/DoctorsNearMe.tsx";
import NotFound from "./pages/NotFound.tsx";
import Blog from "./pages/Blog.tsx";
import BlogPost from "./pages/BlogPost.tsx";
import About from "./pages/About.tsx";
import ForDoctors from "./pages/ForDoctors.tsx";
import Terms from "./pages/Terms.tsx";
import Privacy from "./pages/Privacy.tsx";
import Grievance from "./pages/Grievance.tsx";
import Unsubscribe from "./pages/Unsubscribe.tsx";
import Connect from "./pages/Connect.tsx";
import Alternatives from "./pages/Alternatives.tsx";
import CompetitorAlternative from "./pages/CompetitorAlternative.tsx";
import Hospital from "./pages/Hospital.tsx";
import HospitalPublic from "./pages/HospitalPublic.tsx";
import Labs from "./pages/Labs.tsx";
import LabPublic from "./pages/LabPublic.tsx";
import BookOffline from "./pages/BookOffline.tsx";
import OAuthConsent from "./pages/OAuthConsent.tsx";
import BookingConfirmed from "./pages/BookingConfirmed.tsx";
import ConsultRoom from "./pages/ConsultRoom.tsx";
import Jobs from "./pages/Jobs.tsx";
import MedicalVacancy from "./pages/MedicalVacancy.tsx";
import CollegeJobs from "./pages/CollegeJobs.tsx";
import MBBSJobs from "./pages/MBBSJobs.tsx";
import JuniorResidentJobs from "./pages/JuniorResidentJobs.tsx";
import SeniorResidentJobs from "./pages/SeniorResidentJobs.tsx";
import MedicalOfficerJobs from "./pages/MedicalOfficerJobs.tsx";
import Telemedicine from "./pages/Telemedicine.tsx";
import OnlineConsultation from "./pages/OnlineConsultation.tsx";
import DoctorDirectory from "./pages/DoctorDirectory.tsx";
import HealthAssistant from "./pages/HealthAssistant.tsx";



const queryClient = new QueryClient();

// Sends a page_view to Google Analytics on every client-side route change.
const RouteAnalytics = () => {
  const location = useLocation();
  useEffect(() => {
    analytics.pageView(location.pathname + location.search);
  }, [location.pathname, location.search]);
  return null;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <RouteAnalytics />
          <div className="pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0">
          <DoctorApprovalWatcher />
          <ConsultJoinWatcher />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />

            <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
            <Route path="/doctor/*" element={<ProtectedRoute requireRole="doctor"><Doctor /></ProtectedRoute>} />
            <Route path="/patient/*" element={<ProtectedRoute requireRole="patient"><Patient /></ProtectedRoute>} />
            <Route path="/booking-confirmed/:id" element={<ProtectedRoute><BookingConfirmed /></ProtectedRoute>} />
            <Route path="/consult/:appointmentId" element={<ProtectedRoute><ConsultRoom /></ProtectedRoute>} />
            <Route path="/admin/*" element={<ProtectedRoute requireRole="admin"><Admin /></ProtectedRoute>} />
            <Route path="/hospital" element={<ProtectedRoute><Hospital /></ProtectedRoute>} />
            <Route path="/h/:id" element={<HospitalPublic />} />
            <Route path="/labs" element={<Labs />} />
            <Route path="/lab/:id" element={<LabPublic />} />
            <Route path="/lab/:id/:slug" element={<LabPublic />} />
            <Route path="/d/:id" element={<DoctorPublic />} />
            <Route path="/d/:id/:slug" element={<DoctorPublic />} />
            {/* Legacy doctor URLs → canonical /d/{id}/{slug} */}
            <Route path="/doctors/:id" element={<LegacyDoctorRedirect />} />
            <Route path="/doctor-profile/:id" element={<LegacyDoctorRedirect />} />
            <Route path="/profile/:id" element={<LegacyDoctorRedirect />} />
            <Route path="/dr/:id" element={<LegacyDoctorRedirect />} />


            <Route path="/book-offline" element={<BookOffline />} />
            <Route path="/doctors" element={<BrowseDoctors mode="all" />} />
            <Route path="/doctors/near-me" element={<DoctorsNearMe />} />
            <Route path="/telemedicine" element={<Telemedicine />} />
            <Route path="/online-consultation" element={<OnlineConsultation />} />
            <Route path="/doctor-directory" element={<DoctorDirectory />} />
            <Route path="/health-assistant" element={<HealthAssistant />} />
            <Route path="/doctors/page/:page" element={<BrowseDoctors mode="all" />} />
            <Route path="/doctors/specialty/:specialty" element={<BrowseDoctors mode="specialty" />} />
            <Route path="/doctors/specialty/:specialty/page/:page" element={<BrowseDoctors mode="specialty" />} />
            <Route path="/doctors/in/:city" element={<BrowseDoctors mode="city" />} />
            <Route path="/doctors/in/:city/page/:page" element={<BrowseDoctors mode="city" />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/jobs" element={<Jobs />} />
            <Route path="/jobs/college/:slug" element={<CollegeJobs />} />
            <Route path="/medical-vacancy" element={<MedicalVacancy />} />
            <Route path="/mbbs-jobs" element={<MBBSJobs />} />
            <Route path="/junior-resident-jobs" element={<JuniorResidentJobs />} />
            <Route path="/senior-resident-jobs" element={<SeniorResidentJobs />} />
            <Route path="/medical-officer-jobs" element={<MedicalOfficerJobs />} />

            <Route path="/for-doctors" element={<ForDoctors />} />
            <Route path="/about" element={<About />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/grievance" element={<Grievance />} />
            <Route path="/unsubscribe" element={<Unsubscribe />} />
            <Route path="/alternatives" element={<Alternatives />} />
            <Route path="/alternatives/:slug" element={<CompetitorAlternative />} />
            <Route path="/practo-alternative" element={<CompetitorAlternative fixedSlug="practo" />} />
            <Route path="/connect" element={<Connect />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </div>
          <FloatingConsultButton />
          <MobileBottomNav />

        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
