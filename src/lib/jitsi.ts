// Generate a unique Jitsi Meet room name and an in-app call URL for an appointment.
export const generateRoomName = (appointmentId: string) =>
  `instantclinic-${appointmentId.slice(0, 8)}-${Math.random().toString(36).slice(2, 8)}`;

export const roomUrl = (room: string) => `${window.location.origin}/call/${encodeURIComponent(room)}`;

export const roomNameFromLink = (link: string | null | undefined): string | null => {
  if (!link) return null;
  try {
    // Existing links may be https://meet.jit.si/<room> OR /call/<room>
    const u = new URL(link, window.location.origin);
    const parts = u.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] || null;
  } catch {
    return null;
  }
};

// Backwards compatible: returns an in-app /call/<room> URL.
export const generateJitsiLink = (appointmentId: string) => roomUrl(generateRoomName(appointmentId));
