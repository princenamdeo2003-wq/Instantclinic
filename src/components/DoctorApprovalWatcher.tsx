import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

/**
 * Watches the signed-in doctor's approval status and sends them straight to the
 * doctor dashboard the moment an admin approves the profile.
 */
export const DoctorApprovalWatcher = () => {
  const { user, roles } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const handled = useRef(false);
  // keep latest path without re-subscribing
  const pathRef = useRef(location.pathname);
  pathRef.current = location.pathname;

  const isDoctor = roles.includes("doctor");

  useEffect(() => {
    if (!user || !isDoctor) return;
    let cancelled = false;
    let lastStatus: string | null = null;

    const goToDashboard = () => {
      if (handled.current) return;
      handled.current = true;
      toast.success("Your doctor profile is approved — welcome aboard!");
      if (!pathRef.current.startsWith("/doctor")) {
        navigate("/doctor", { replace: true });
      }
    };

    const check = async () => {
      const { data } = await supabase
        .from("doctors")
        .select("status")
        .eq("user_id", user.id)
        .maybeSingle();
      if (cancelled || !data) return;
      const status = data.status as string;
      if (lastStatus === null) {
        // first read: only redirect if they are stranded outside the dashboard
        lastStatus = status;
        return;
      }
      if (lastStatus !== "approved" && status === "approved") goToDashboard();
      lastStatus = status;
    };

    check();
    const poll = window.setInterval(check, 30000);

    const channel = supabase
      .channel(`doctor-approval-${user.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "doctors", filter: `user_id=eq.${user.id}` },
        (payload) => {
          const next = (payload.new as { status?: string } | null)?.status;
          const prev = (payload.old as { status?: string } | null)?.status;
          if (next === "approved" && prev !== "approved") goToDashboard();
          if (next) lastStatus = next;
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      window.clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [user, isDoctor, navigate]);

  return null;
};

export default DoctorApprovalWatcher;
