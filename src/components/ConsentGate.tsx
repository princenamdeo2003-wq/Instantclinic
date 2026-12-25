import { Link } from "react-router-dom";
import { AlertTriangle, PhoneCall } from "lucide-react";
import {
  CONSENT_VERSION,
  EMERGENCY_NUMBER,
  GUARDIAN_DECLARATION_EN,
  GUARDIAN_DECLARATION_HI,
  MARKETING_CONSENT_EN,
  MARKETING_CONSENT_HI,
  PRIVACY_CONSENT_EN,
  PRIVACY_CONSENT_HI,
  TELEMEDICINE_CONSENT_EN,
  TELEMEDICINE_CONSENT_HI,
  hasEmergencyRedFlag,
  type ConsentState,
} from "@/lib/consent";

/**
 * Checkbox consent gate shown before booking submit and in the ConsultRoom
 * pre-join lobby. Telemedicine + privacy/data + 18+/guardian are required;
 * marketing is a separate, unchecked, optional opt-in.
 */
export const ConsentGate = ({
  value,
  onChange,
  idPrefix = "consent",
  showMarketing = true,
  showGuardian = true,
  dark = false,
}: {
  value: ConsentState;
  onChange: (next: ConsentState) => void;
  idPrefix?: string;
  showMarketing?: boolean;
  showGuardian?: boolean;
  dark?: boolean;
}) => {
  const box = dark
    ? "rounded-xl border border-white/20 bg-white/5 p-4 space-y-3 text-left"
    : "rounded-xl border bg-muted/30 p-4 space-y-3 text-left";
  const main = dark ? "text-sm text-white" : "text-sm";
  const sub = dark ? "text-xs text-white/70" : "text-xs text-muted-foreground";
  const link = dark ? "underline text-emerald-300" : "underline text-primary";

  const row = (
    key: keyof ConsentState,
    labelEn: string,
    labelHi: string,
    extra?: React.ReactNode,
  ) => (
    <div key={key} className="flex items-start gap-2.5">
      <input
        id={`${idPrefix}-${key}`}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
        checked={value[key]}
        onChange={(e) => onChange({ ...value, [key]: e.target.checked })}
      />
      <label htmlFor={`${idPrefix}-${key}`} className={`${main} leading-snug cursor-pointer`}>
        {labelEn}
        <span className={`block ${sub} mt-0.5`}>{labelHi}</span>
        {extra}
      </label>
    </div>
  );

  return (
    <div className={box}>
      <p className={`${main} font-semibold`}>
        Consent / सहमति{" "}
        <span className={`${sub} font-normal`}>(version {CONSENT_VERSION})</span>
      </p>

      {row(
        "telemedicine",
        "I consent to this teleconsultation and understand its limits (details below).",
        "मैं इस टेलीकंसल्टेशन के लिए सहमति देता/देती हूँ और इसकी सीमाएँ समझता/समझती हूँ (विवरण नीचे)।",
        <details className="mt-1.5">
          <summary className={`${sub} cursor-pointer underline`}>
            Read full consent / पूरी सहमति पढ़ें
          </summary>
          <ul className={`list-disc pl-5 mt-2 space-y-1.5 ${sub}`}>
            {TELEMEDICINE_CONSENT_EN.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <ul className={`list-disc pl-5 mt-2 space-y-1.5 ${sub}`}>
            {TELEMEDICINE_CONSENT_HI.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </details>,
      )}

      {row("privacy", PRIVACY_CONSENT_EN, PRIVACY_CONSENT_HI)}

      {showGuardian && row("guardian", GUARDIAN_DECLARATION_EN, GUARDIAN_DECLARATION_HI)}

      {showMarketing && row("marketing", MARKETING_CONSENT_EN, MARKETING_CONSENT_HI)}

      <p className={sub}>
        See our{" "}
        <Link to="/terms" className={link} target="_blank" rel="noopener noreferrer">
          Terms
        </Link>{" "}
        and{" "}
        <Link to="/privacy" className={link} target="_blank" rel="noopener noreferrer">
          Privacy Policy
        </Link>
        . To withdraw consent or raise a concern, use the{" "}
        <Link to="/grievance" className={link} target="_blank" rel="noopener noreferrer">
          Grievance page
        </Link>
        .
      </p>
    </div>
  );
};

/** "Not for emergencies" note for booking review steps. */
export const NotForEmergenciesNote = ({ dark = false }: { dark?: boolean }) => (
  <p
    className={
      dark
        ? "text-xs text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-lg px-3 py-2"
        : "text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
    }
    role="note"
  >
    <strong>Not for emergencies:</strong> InstantClinic is for non-emergency consultations only.
    If this is an emergency, call{" "}
    <a href={`tel:${EMERGENCY_NUMBER}`} className="font-bold underline">
      {EMERGENCY_NUMBER}
    </a>{" "}
    or go to the nearest hospital now. / <strong>आपातकाल के लिए नहीं:</strong> आपातकाल में तुरंत{" "}
    <a href={`tel:${EMERGENCY_NUMBER}`} className="font-bold underline">
      {EMERGENCY_NUMBER}
    </a>{" "}
    पर कॉल करें या नज़दीकी अस्पताल जाएँ।
  </p>
);

/**
 * Warning shown when the booking reason mentions a possible emergency
 * symptom. Warns only — it never blocks the booking.
 */
export const EmergencyReasonWarning = ({ reason }: { reason: string }) => {
  if (!hasEmergencyRedFlag(reason)) return null;
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-300 bg-red-50 px-3 py-2.5 text-sm text-red-900 space-y-1"
    >
      <p className="flex items-start gap-2 font-semibold">
        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
        This may be an emergency — do not wait for an online appointment.
      </p>
      <p className="text-xs leading-relaxed">
        Symptoms like chest pain, severe breathlessness, stroke signs, fainting, seizures or
        severe bleeding need immediate in-person care. Call{" "}
        <a href={`tel:${EMERGENCY_NUMBER}`} className="font-bold underline">
          {EMERGENCY_NUMBER}
        </a>{" "}
        now or go to the nearest hospital. / यह आपातकाल हो सकता है — ऑनलाइन अपॉइंटमेंट का इंतज़ार न
        करें, तुरंत{" "}
        <a href={`tel:${EMERGENCY_NUMBER}`} className="font-bold underline">
          {EMERGENCY_NUMBER}
        </a>{" "}
        पर कॉल करें या नज़दीकी अस्पताल जाएँ।
      </p>
      <a
        href={`tel:${EMERGENCY_NUMBER}`}
        className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
      >
        <PhoneCall className="w-3.5 h-3.5" /> Call {EMERGENCY_NUMBER}
      </a>
    </div>
  );
};
