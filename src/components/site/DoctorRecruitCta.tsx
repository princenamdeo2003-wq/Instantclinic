import { Link } from "react-router-dom";
import { Stethoscope } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/** Recruitment block shown on public doctor/hospital profile pages. */
const DoctorRecruitCta = ({ className = "" }: { className?: string }) => (
  <Card className={`p-6 flex flex-wrap items-center justify-between gap-4 ${className}`}>
    <div className="flex items-start gap-3">
      <Stethoscope className="w-5 h-5 text-primary shrink-0 mt-0.5" />
      <div>
        <h2 className="text-sm font-semibold">Are you a doctor?</h2>
        <p className="text-sm text-muted-foreground">
          Claim or create your free InstantClinic profile — free listing, online and clinic bookings, secure in-site video
          consults.{" "}
          <Link to="/for-doctors" className="text-primary underline underline-offset-2">
            See how it works for doctors
          </Link>
          .
        </p>
      </div>
    </div>
    <Link to="/for-doctors">
      <Button variant="hero" className="rounded-full">Claim your free profile</Button>
    </Link>
  </Card>
);

export default DoctorRecruitCta;
