import { useEffect } from "react";

/** Marks a "not found" state as noindex so Google doesn't report it as a soft 404. */
const NoIndex = () => {
  useEffect(() => {
    let m = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!m) { m = document.createElement("meta"); m.name = "robots"; document.head.appendChild(m); }
    const prev = m.content;
    m.content = "noindex, follow";
    document.title = "Page not found | Instant Clinic";
    return () => { if (m) m.content = prev || "index, follow"; };
  }, []);
  return null;
};
export default NoIndex;
