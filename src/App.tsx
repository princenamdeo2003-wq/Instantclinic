import { lazy, Suspense, useEffect } from "react";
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
const Auth = lazy(() => import("./pages/Auth.tsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.tsx"));
const Onboarding = lazy(() => import("./pages/Onboarding.tsx"));
const Doctor = lazy(() => import("./pages/Doctor.tsx"));
const Patient = lazy(() => import("./pages/Patient.tsx"));
const Admin = lazy(() => import("./pages/Admin.tsx"));
const DoctorPublic = lazy(() => import("./pages/DoctorPublic.tsx"));
const LegacyDoctorRedirect = lazy(() => import("./pages/LegacyDoctorRedirect.tsx"));
const BrowseDoctors = lazy(() => import("./pages/BrowseDoctors.tsx"));
const DoctorsNearMe = lazy(() => import("./pages/DoctorsNearMe.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const Blog = lazy(() => import("./pages/Blog.tsx"));
const BlogPost = lazy(() => import("./pages/BlogPost.tsx"));
const About = lazy(() => import("./pages/About.tsx"));
const ForDoctors = lazy(() => import("./pages/ForDoctors.tsx"));
const Terms = lazy(() => import("./pages/Terms.tsx"));
const Privacy = lazy(() => import("./pages/Privacy.tsx"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe.tsx"));
const Connect = lazy(() => import("./pages/Connect.tsx"));
const Alternatives = lazy(() => import("./pages/Alternatives.tsx"));
const CompetitorAlternative = lazy(() => import("./pages/CompetitorAlternative.tsx"));
const Hospital = lazy(() => import("./pages/Hospital.tsx"));
const HospitalPublic = lazy(() => import("./pages/HospitalPublic.tsx"));
const Labs = lazy(() => import("./pages/Labs.tsx"));
const LabPublic = lazy(() => import("./pages/LabPublic.tsx"));
const BookOffline = lazy(() => import("./pages/BookOffline.tsx"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent.tsx"));
const BookingConfirmed = lazy(() => import("./pages/BookingConfirmed.tsx"));
const ConsultRoom = lazy(() => import("./pages/ConsultRoom.tsx"));
const Jobs = lazy(() => import("./pages/Jobs.tsx"));
const MedicalVacancy = lazy(() => import("./pages/MedicalVacancy.tsx"));
const CollegeJobs = lazy(() => import("./pages/CollegeJobs.tsx"));
const MBBSJobs = lazy(() => import("./pages/MBBSJobs.tsx"));
const JuniorResidentJobs = lazy(() => import("./pages/JuniorResidentJobs.tsx"));
const SeniorResidentJobs = lazy(() => import("./pages/SeniorResidentJobs.tsx"));
const MedicalOfficerJobs = lazy(() => import("./pages/MedicalOfficerJobs.tsx"));
const Telemedicine = lazy(() => import("./pages/Telemedicine.tsx"));
const OnlineConsultation = lazy(() => import("./pages/OnlineConsultation.tsx"));
const DoctorDirectory = lazy(() => import("./pages/DoctorDirectory.tsx"));
const HealthAssistant = lazy(() => import("./pages/HealthAssistant.tsx"));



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
          <Suspense fallback={<div role="status" className="container min-h-[60vh] pt-28">Loading page…</div>}>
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
            <Route path="/unsubscribe" element={<Unsubscribe />} />
            <Route path="/alternatives" element={<Alternatives />} />
            <Route path="/alternatives/:slug" element={<CompetitorAlternative />} />
            <Route path="/practo-alternative" element={<CompetitorAlternative fixedSlug="practo" />} />
            <Route path="/connect" element={<Connect />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          </div>
          <FloatingConsultButton />
          <MobileBottomNav />

        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
