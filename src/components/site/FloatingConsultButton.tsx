import { Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import QuickConsultDialog from "@/components/site/QuickConsultDialog";
import { useLocation } from "react-router-dom";

const HIDDEN_PATHS = ["/auth", "/reset-password", "/onboarding", "/doctor", "/admin", "/call"];

const FloatingConsultButton = () => {
  const location = useLocation();
  const shouldHide = HIDDEN_PATHS.some((p) => location.pathname.startsWith(p));

  if (shouldHide) return null;

  return (
    <div className="fixed bottom-8 right-8 z-50 hidden md:block">
      <QuickConsultDialog
        trigger={
          <Button
            variant="hero"
            size="lg"
            className="rounded-full shadow-elevated animate-float gap-2 px-5 py-6 text-base"
            aria-label="Consult now"
          >
            <Video className="w-5 h-5" />
            <span className="hidden sm:inline font-medium">Consult now</span>
          </Button>
        }
      />
    </div>
  );
};

export default FloatingConsultButton;
