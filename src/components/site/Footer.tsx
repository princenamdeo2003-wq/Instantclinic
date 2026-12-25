import logo from "@/assets/logo.jpeg";
import { Link } from "react-router-dom";
import { CLINIC_NAP } from "@/components/site/LocalBusinessCard";

// Only specialties and practice cities that have approved doctors, so no link leads to an empty page.
const SPECIALTIES = ["Endocrinology", "General Physician", "Internal Medicine", "ENT", "Homeopathy"];
const CITIES = ["Bhopal", "Satna", "Khandwa", "Pune", "Jeypore"];

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const Footer = () => (
  <footer className="bg-foreground text-background pt-20 pb-10">
    <div className="container">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 mb-16">
        <div className="lg:col-span-2">
          <Link to="/" className="flex items-center gap-2.5" aria-label="InstantClinic home">
            <img src={logo} alt="InstantClinic logo" width={44} height={44} className="w-11 h-11 rounded-xl object-contain bg-background" />
            <span className="font-display text-xl font-semibold">InstantClinic</span>
          </Link>
          <p className="mt-5 text-background/80 max-w-sm leading-relaxed">
            Browse doctors for online consultations and in-clinic appointments across India. Availability depends on each doctor’s listed schedule.
          </p>
          <address className="mt-4 not-italic text-sm text-background/80 leading-relaxed">
            {CLINIC_NAP.street}, {CLINIC_NAP.city}, {CLINIC_NAP.region}, {CLINIC_NAP.country}
            <br />
            <a href={`tel:${CLINIC_NAP.phone}`} className="underline hover:text-background transition-smooth">{CLINIC_NAP.phoneDisplay}</a>
            {" · "}
            <a href={CLINIC_NAP.mapUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-background transition-smooth">View on Google Maps</a>
            <br />
            {CLINIC_NAP.hours}
          </address>
          <p className="mt-4 text-sm text-background/80">
            Contact:{" "}
            <a href="mailto:instantclinic@instantclinic.online" className="underline hover:text-background transition-smooth">
              instantclinic@instantclinic.online
            </a>
          </p>
          <p className="mt-4 text-sm font-semibold text-red-300">
            Medical emergency? Call{" "}
            <a href="tel:112" className="underline hover:text-red-200">112</a>
            {" "}or go to the nearest hospital. InstantClinic is not for emergencies.
            <span className="block font-normal text-background/80">आपातकाल में तुरंत 112 पर कॉल करें या नज़दीकी अस्पताल जाएँ।</span>
          </p>
          <div className="mt-4 inline-flex flex-col gap-0.5 rounded-xl border border-background/25 bg-background/10 px-3.5 py-2.5">
            <span className="text-[11px] uppercase tracking-[0.14em] text-background/70">MSME Registered</span>
            <span className="text-sm font-medium">Reg. No. UDYAM-MP-40-0034929</span>
          </div>
        </div>

        <div>
          <div className="font-semibold mb-4">Specialties</div>
          <ul className="space-y-2.5">
            {SPECIALTIES.map((s) => (
              <li key={s}>
                <Link to={`/doctors/specialty/${slugify(s)}`} className="text-background/80 hover:text-background transition-smooth text-sm">
                  {s}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="font-semibold mb-4">Cities</div>
          <ul className="space-y-2.5">
            {CITIES.map((c) => (
              <li key={c}>
                <Link to={`/doctors/in/${slugify(c)}`} className="text-background/80 hover:text-background transition-smooth text-sm">
                  Doctors in {c}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="font-semibold mb-4">Company</div>
          <ul className="space-y-2.5">
            <li><Link to="/for-doctors" className="text-background/80 hover:text-background transition-smooth text-sm">For doctors</Link></li>
            <li><Link to="/about" className="text-background/80 hover:text-background transition-smooth text-sm">About us</Link></li>
            <li><Link to="/doctors" className="text-background/80 hover:text-background transition-smooth text-sm">All doctors</Link></li>
            <li><Link to="/labs" className="text-background/80 hover:text-background transition-smooth text-sm">Diagnostic labs</Link></li>
            <li><Link to="/hospital?kind=lab" className="text-background/80 hover:text-background transition-smooth text-sm">Register your lab</Link></li>
            <li><Link to="/doctors/near-me" className="text-background/80 hover:text-background transition-smooth text-sm">Best doctor near me</Link></li>
            <li><Link to="/telemedicine" className="text-background/80 hover:text-background transition-smooth text-sm">Telemedicine in India</Link></li>
            <li><Link to="/online-consultation" className="text-background/80 hover:text-background transition-smooth text-sm">Online doctor consultation</Link></li>
            <li><Link to="/online-consultation" className="text-background/80 hover:text-background transition-smooth text-sm">How it works</Link></li>
            <li><Link to="/alternatives" className="text-background/80 hover:text-background transition-smooth text-sm">Compare with other apps</Link></li>
            <li><Link to="/blog" className="text-background/80 hover:text-background transition-smooth text-sm">Health blog</Link></li>
            <li><Link to="/blog" className="text-background/80 hover:text-background transition-smooth text-sm">Health awareness</Link></li>
            <li><Link to="/jobs" className="text-background/80 hover:text-background transition-smooth text-sm">Medical vacancy</Link></li>
            <li><Link to="/privacy" className="text-background/80 hover:text-background transition-smooth text-sm">Privacy</Link></li>
            <li><Link to="/online-consultation" className="text-background/80 hover:text-background transition-smooth text-sm">FAQ</Link></li>
            <li><Link to="/grievance" className="text-background/80 hover:text-background transition-smooth text-sm">Grievance redressal</Link></li>
            <li><Link to="/terms" className="text-background/80 hover:text-background transition-smooth text-sm">Terms &amp; conditions</Link></li>
            <li><Link to="/health-assistant" className="text-background/80 hover:text-background transition-smooth text-sm">AI Health Assistant</Link></li>
            <li><Link to="/connect" className="text-background/80 hover:text-background transition-smooth text-sm">Connect AI assistant</Link></li>
            <li><Link to="/doctors/in/bhopal" className="text-background/80 hover:text-background transition-smooth text-sm">Online doctor in Bhopal</Link></li>
            <li><Link to="/doctors/specialty/endocrinology" className="text-background/80 hover:text-background transition-smooth text-sm">Diabetes & thyroid specialist</Link></li>
            <li><Link to="/practo-alternative" className="text-background/80 hover:text-background transition-smooth text-sm">Practo alternative</Link></li>
            <li><Link to="/auth" className="text-background/80 hover:text-background transition-smooth text-sm">Sign in</Link></li>
          </ul>

        </div>
      </div>

      <div className="pt-8 border-t border-background/20 flex flex-col sm:flex-row gap-4 justify-between text-sm text-background/75">
        <div>© {new Date().getFullYear()} InstantClinic. All rights reserved.</div>
        <div className="flex gap-6">
          <Link to="/terms" className="hover:text-background">Terms</Link>
          <Link to="/privacy" className="hover:text-background">Privacy</Link>
          <Link to="/grievance" className="hover:text-background">Grievance</Link>
          <a href="tel:112" className="font-semibold text-red-300 hover:text-red-200">Emergency: 112</a>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
