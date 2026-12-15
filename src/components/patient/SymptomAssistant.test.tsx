import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SymptomAssistant from "./SymptomAssistant";
import { reviewHealthIntake } from "@/lib/healthAssistant";
vi.mock("@/lib/healthAssistant", () => ({ reviewHealthIntake: vi.fn() }));
const mount = () => render(<MemoryRouter><QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}><SymptomAssistant /></QueryClientProvider></MemoryRouter>);
describe("health intake consent and safety", () => {
  beforeEach(() => vi.clearAllMocks());
  it("does not send health details before consent", () => {
    mount(); fireEvent.change(screen.getByLabelText("Describe your symptoms"), { target: { value: "Headache since yesterday" } });
    fireEvent.click(screen.getByRole("button", { name: "Review symptoms" }));
    expect(reviewHealthIntake).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Please agree");
  });
  it("does not invoke AI for detected emergencies", () => {
    mount(); fireEvent.change(screen.getByLabelText("Describe your symptoms"), { target: { value: "Severe chest pain" } });
    expect(screen.getByRole("button", { name: "Review symptoms" })).toBeDisabled();
    expect(reviewHealthIntake).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Seek emergency care now");
  });
});
