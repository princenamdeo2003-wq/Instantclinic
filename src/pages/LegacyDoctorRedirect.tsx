import { useEffect } from "react";
import { Navigate, useParams, useSearchParams } from "react-router-dom";

/**
 * Legacy doctor URL handler (e.g. /doctors/{id}, /profile/{id}, /doctor-profile/{id}).
 * Static hosting cannot emit a real 301, so we emit the strongest client-side
 * equivalent: an immediate history-replacing redirect plus a canonical link that
 * points at the new /d/{id}/{slug} page, which is what Google consolidates on.
 */
const LegacyDoctorRedirect = () => {
  const { id } = useParams();
  const [params] = useSearchParams();
  const target = id ? `/d/${id}` : "/doctors";
  const qs = params.toString();
  const to = qs ? `${target}?${qs}` : target;

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "canonical";
    link.href = `https://www.instantclinic.online${target}`;
    document.head.appendChild(link);
    return () => {
      link.remove();
    };
  }, [target]);

  return <Navigate to={to} replace />;
};

export default LegacyDoctorRedirect;
