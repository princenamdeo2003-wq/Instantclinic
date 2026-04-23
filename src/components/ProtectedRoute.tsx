import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth, AppRole } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

const FullScreenLoader = () => (
  <div className="min-h-screen grid place-items-center bg-background">
    <Loader2 className="w-8 h-8 animate-spin text-primary" />
  </div>
);

export const ProtectedRoute = ({
  children,
  requireRole,
}: {
  children: ReactNode;
  requireRole?: AppRole | AppRole[];
}) => {
  const { user, roles, loading, rolesLoading } = useAuth();
  const location = useLocation();

  if (loading || rolesLoading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/auth" state={{ from: location.pathname }} replace />;

  if (requireRole) {
    const required = Array.isArray(requireRole) ? requireRole : [requireRole];
    const hasRole = required.some((r) => roles.includes(r));
    if (!hasRole) {
      // No role yet -> onboarding; otherwise route to first role they have
      if (roles.length === 0) return <Navigate to="/onboarding" replace />;
      if (roles.includes("admin")) return <Navigate to="/admin" replace />;
      if (roles.includes("doctor")) return <Navigate to="/doctor" replace />;
      if (roles.includes("patient")) return <Navigate to="/patient" replace />;
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
};
