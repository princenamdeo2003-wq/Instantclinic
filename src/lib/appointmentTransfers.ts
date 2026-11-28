export const isAppointmentTransferEligible = (
  status: string,
  scheduledAt: string,
  now: Date = new Date(),
) => {
  const appointmentTime = new Date(scheduledAt).getTime();
  return status === "pending" && Number.isFinite(appointmentTime) && appointmentTime <= now.getTime();
};

export const isFutureAppointmentTime = (scheduledAt: string, now: Date = new Date()) => {
  const appointmentTime = new Date(scheduledAt).getTime();
  return Number.isFinite(appointmentTime) && appointmentTime > now.getTime();
};
