import { Card } from "@/components/ui/card";
import { MapPin, Phone, Mail, Clock, BadgeCheck } from "lucide-react";

export const CLINIC_NAP = {
  name: "Instant Clinic",
  street: undefined,
  city: undefined,
  region: undefined,
  postalCode: undefined,
  country: "India",
  phone: "+918770536533",
  phoneDisplay: "+91 87705 36533",
  email: "drprince@instantclinic.online",
  hours: "Open 24 hours, 7 days a week (online consultations)",
  mapUrl: undefined,
};

/** Visible NAP (name, address, phone) block — required signal for Google's local pack. */
const LocalBusinessCard = ({ heading = "Instant Clinic — contact & hours" }: { heading?: string }) => (
  <Card className="p-6">
    <h2 className="font-display text-2xl font-semibold tracking-tight">{heading}</h2>
    <address className="not-italic mt-4 grid gap-3 text-sm">
      {CLINIC_NAP.street && <div className="flex items-start gap-2">
        <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
        <span>
          {CLINIC_NAP.street}, {CLINIC_NAP.city}, {CLINIC_NAP.region} {CLINIC_NAP.postalCode}, {CLINIC_NAP.country}
          {CLINIC_NAP.mapUrl && <>
            {" · "}
            <a href={CLINIC_NAP.mapUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">
              View on Google Maps
            </a>
          </>}
        </span>
      </div>}
      <div className="flex items-start gap-2">
        <Phone className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
        <a href={`tel:${CLINIC_NAP.phone}`} className="hover:text-primary">{CLINIC_NAP.phoneDisplay}</a>
      </div>
      <div className="flex items-start gap-2">
        <Mail className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
        <a href={`mailto:${CLINIC_NAP.email}`} className="hover:text-primary">{CLINIC_NAP.email}</a>
      </div>
      <div className="flex items-start gap-2">
        <Clock className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
        <span>{CLINIC_NAP.hours}</span>
      </div>
      <div className="flex items-start gap-2 text-muted-foreground">
        <BadgeCheck className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
        <span>MSME Udyam Registration: UDYAM-MP-40-0034929</span>
      </div>
    </address>
  </Card>
);

export default LocalBusinessCard;
