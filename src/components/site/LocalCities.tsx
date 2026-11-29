import { useEffect } from "react";
import { Link } from "react-router-dom";
import { MapPin, ArrowRight, ExternalLink } from "lucide-react";
import { PRACTICE_CITIES, practiceCityMapUrl } from "@/lib/practiceCities";
import { Button } from "@/components/ui/button";

export const INDIA_CITIES = PRACTICE_CITIES;

const SITE = "https://www.instantclinic.online";
const slug = (c: string) => c.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const localSeoKeywords = [
  "consult doctor near me", "doctor near me", "online doctor near me",
  ...INDIA_CITIES.slice(0, 12).map((c) => `online doctor in ${c}`),
];

const LocalCities = ({ id = "local-cities", cityBlocks = false }: { id?: string; cityBlocks?: boolean }) => {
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
        {cityBlocks ? "Doctor near me — find doctors by city" : "Consult a doctor near you, or online in your city"}
      </h2>
      <p className="text-muted-foreground max-w-3xl mb-6">
         Looking to consult a doctor near you? Browse approved doctors with practice addresses
         in the cities below. Check each doctor’s profile for online consultations and clinic visits.
      </p>
      <Link to="/doctors/near-me" className="inline-flex items-center gap-2 font-medium text-primary hover:underline mb-6">
        <MapPin className="w-4 h-4" /> Find doctors near me
      </Link>
      {cityBlocks ? (
        <>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {INDIA_CITIES.map((city) => {
              const mapUrl = practiceCityMapUrl(city);
              return (
                <li key={city} className="rounded-lg border border-border bg-card p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
                    <h3 className="font-display text-xl font-semibold">Doctors in {city}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">Browse approved doctors with saved practice addresses in {city}. Check profiles for consultation options, fees and available slots.</p>
                  <Button asChild variant="outline" className="mt-auto justify-between">
                    <Link to={`/doctors/in/${slug(city)}`}>View doctors in {city} <ArrowRight className="h-4 w-4 shrink-0" /></Link>
                  </Button>
                  {mapUrl && (
                    <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-primary underline underline-offset-4">
                      <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" /> Explore {city} on Google Maps
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-sm text-muted-foreground mt-5">City Maps links show the city, not an Instant Clinic branch. For a clinic visit, confirm the practice address and availability on the doctor's profile.</p>
        </>
      ) : (
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {INDIA_CITIES.map((c) => (
          <li key={c}>
            <Link to={`/doctors/in/${slug(c)}`} className="block rounded-md border px-3 py-2 text-sm hover:border-primary hover:text-primary transition-smooth">
              Online doctor in {c}
            </Link>
          </li>
        ))}
      </ul>
      )}
    </section>
  );
};

export default LocalCities;
