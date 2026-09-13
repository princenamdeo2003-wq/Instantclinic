// Lightweight Google Analytics (gtag) event helper.
// Safe no-op when gtag is not loaded (e.g. SSR, ad blockers).

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export type GAEventParams = Record<string, unknown> & {
  // Standard GA4 ecommerce-style fields we use for conversion tracking
  value?: number;
  currency?: string;
  doctor_id?: string;
  doctor_name?: string;
  specialty?: string;
  visit_type?: "online" | "clinic";
  preferred_window?: string;
  source?: string;
};

export function trackEvent(name: string, params: GAEventParams = {}) {
  try {
    if (typeof window === "undefined") return;
    const gtag = window.gtag;
    if (typeof gtag === "function") {
      gtag("event", name, params);
    } else {
      // Fallback: push directly to the dataLayer so events queue until gtag loads.
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: name, ...params });
    }
  } catch {
    /* never break UX on analytics failures */
  }
}

// Named helpers — keep event names stable so GA reports are consistent.
export const analytics = {
  pageView: (path: string, title?: string) =>
    trackEvent("page_view", { page_path: path, page_title: title || document.title }),
  consultStarted: (params: GAEventParams = {}) =>
    trackEvent("consult_started", { source: "quick_consult", ...params }),
  consultDraftSubmitted: (params: GAEventParams = {}) =>
    trackEvent("consult_draft_submitted", { source: "quick_consult", ...params }),
  findDoctorsViewed: (params: GAEventParams = {}) =>
    trackEvent("find_doctors_view", { item_category: "doctor_list", ...params }),
  bookingStarted: (params: GAEventParams = {}) =>
    trackEvent("begin_checkout", { currency: "INR", ...params }),
  bookingCompleted: (params: GAEventParams = {}) =>
    trackEvent("appointment_booked", { currency: "INR", ...params }),
  bookingFailed: (params: GAEventParams = {}) =>
    trackEvent("appointment_booking_failed", params),
  doctorViewed: (params: GAEventParams = {}) =>
    trackEvent("view_item", { item_category: "doctor", ...params }),
};
