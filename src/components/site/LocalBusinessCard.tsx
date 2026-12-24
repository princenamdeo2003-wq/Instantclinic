import { Card } from "@/components/ui/card";
import { MapPin, Phone, Mail, Clock, BadgeCheck, ExternalLink } from "lucide-react";

export const CLINIC_NAP = {
  name: "InstantClinic",
  street: "Gandhi Medical College",
  city: "Bhopal",
  region: "Madhya Pradesh",
  postalCode: undefined,
  country: "India",
  phone: "+917067837309",
  phoneDisplay: "+91 70678 37309",
  email: "instantclinic@instantclinic.online",
  hours: "Open 24 hours, 7 days a week (online consultations)",
  mapUrl: "https://maps.app.goo.gl/e9KfAJeQu5BC8mvL6",
};

const ADDRESS_LINE = [
  CLINIC_NAP.street,
  CLINIC_NAP.city,
  CLINIC_NAP.region,
  CLINIC_NAP.postalCode,
  CLINIC_NAP.country,
]
  .filter(Boolean)
  .join(", ");

/** Visible NAP (name, address, phone) block — required signal for Google's local pack. */
const LocalBusinessCard = ({ heading = "InstantClinic — contact & hours" }: { heading?: string }) => (
  <Card className="p-6">
    <h2 className="font-display text-2xl font-semibold tracking-tight">{heading}</h2>
    <address className="not-italic mt-4 grid gap-3 text-sm">
      {ADDRESS_LINE && (
        <div className="flex items-start gap-2">
          <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
          <span>{ADDRESS_LINE}</span>
        </div>
      )}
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
      {CLINIC_NAP.mapUrl && (
        <div className="flex items-start gap-2">
          <ExternalLink className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
          <a
            href={CLINIC_NAP.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-4"
          >
            Google Business Profile — view on Google Maps
          </a>
        </div>
      )}
      <div className="flex items-start gap-2 text-muted-foreground">
        <BadgeCheck className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
        <span>MSME Udyam Registration: UDYAM-MP-40-0034929</span>
      </div>
    </address>
  </Card>
);

export default LocalBusinessCard;
