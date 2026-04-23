// Generate a unique Jitsi Meet room link for an appointment
export const generateJitsiLink = (appointmentId: string) => {
  const slug = `instantclinic-${appointmentId.slice(0, 8)}-${Math.random().toString(36).slice(2, 8)}`;
  return `https://meet.jit.si/${slug}`;
};
