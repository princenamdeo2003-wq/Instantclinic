import { useEffect } from "react";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";

export const INDIA_CITIES = [
  "Mumbai", "Delhi", "Bangalore", "Hyderabad", "Chennai", "Kolkata", "Pune", "Ahmedabad",
  "Jaipur", "Lucknow", "Indore", "Bhopal", "Nagpur", "Patna", "Chandigarh", "Satna",
  "Jabalpur", "Rewa", "Surat", "Kanpur",
];

const SITE = "https://www.instantclinic.online";
const slug = (c: string) => c.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const localSeoKeywords = [
  "consult doctor near me", "doctor near me", "online doctor near me",
  ...INDIA_CITIES.slice(0, 12).map((c) => `online doctor in ${c}`),
];

const LocalCities = ({ id = "local-cities" }: { id?: string }) => {
  useEffect(() => {
    const s = document.createElement("script");
    s.type = "application/ld+json";
    s.dataset.localSeo = id;
    s.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "MedicalBusiness",
      name: "Instant Clinic",
      url: SITE,
      medicalSpecialty: "PrimaryCare",
      areaServed: INDIA_CITIES.map((c) => ({ "@type": "City", name: c, containedInPlace: { "@type": "Country", name: "India" } })),
      availableService: { "@type": "MedicalTherapy", name: "Online doctor consultation" },
    });
    document.head.appendChild(s);
    return () => s.remove();
  }, [id]);

  return (
    <section aria-labelledby={`${id}-heading`} className="container mx-auto px-4 py-14">
      <h2 id={`${id}-heading`} className="font-display text-3xl font-semibold tracking-tight mb-3">
        Consult a doctor near you, or online in your city
      </h2>
      <p className="text-muted-foreground max-w-3xl mb-6">
        Looking to consult a doctor near you? Instant Clinic lists verified doctors across India.
        Book a clinic visit nearby, or see an online doctor in your city by video. It's the same
        verified doctors and digital prescriptions wherever you are.
      </p>
      <Link to="/doctors/near-me" className="inline-flex items-center gap-2 font-medium text-primary hover:underline mb-6">
        <MapPin className="w-4 h-4" /> Find doctors near me
      </Link>
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {INDIA_CITIES.map((c) => (
          <li key={c}>
            <Link to={`/doctors/in/${slug(c)}`} className="block rounded-md border px-3 py-2 text-sm hover:border-primary hover:text-primary transition-smooth">
              Online doctor in {c}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default LocalCities;
