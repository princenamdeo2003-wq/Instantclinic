import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HomeApp from "./HomeApp";

const mocks = vi.hoisted(() => ({ from: vi.fn(), visitType: "clinic" }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "patient-user", user_metadata: {} } }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from, functions: { invoke: vi.fn().mockResolvedValue({ data: { doctors: [] } }) } },
}));

describe("homepage appointment destination", () => {
  beforeEach(() => {
    mocks.from.mockImplementation((table: string) => {
      const data = table === "patients" ? { id: "patient-id" }
        : table === "appointments" ? [{ id: "appointment-id", doctor_id: "doctor-id", scheduled_at: "2027-01-01T10:00:00Z", visit_type: mocks.visitType }]
        : table === "doctors" ? { specialty: null, photo_url: null, user_id: null } : [];
      const chain: Record<string, unknown> = {};
      for (const method of ["select", "eq", "neq", "gte", "order", "limit", "maybeSingle"]) chain[method] = vi.fn(() => chain);
      chain.then = (resolve: (value: unknown) => unknown) => Promise.resolve({ data }).then(resolve);
      return chain;
    });
  });

  it.each([["clinic", "/patient"], ["online", "/consult/appointment-id"]])(
    "uses the saved %s visit type for the appointment link",
    async (visitType, destination) => {
      mocks.visitType = visitType;
      render(<MemoryRouter><HomeApp /></MemoryRouter>);
      expect(await screen.findByRole("link", { name: "Join Consultation" })).toHaveAttribute("href", destination);
      const appointmentQuery = mocks.from.mock.results[mocks.from.mock.calls.findIndex(([table]) => table === "appointments")].value;
      expect(appointmentQuery.select).toHaveBeenCalledWith("id, scheduled_at, visit_type, doctor_id");
    },
  );
});