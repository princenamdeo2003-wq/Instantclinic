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
  it("does not invoke AI for detected emergencies and shows the interstitial", () => {
    mount(); fireEvent.change(screen.getByLabelText("Describe your symptoms"), { target: { value: "Severe chest pain" } });
    expect(reviewHealthIntake).not.toHaveBeenCalled();
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("Seek emergency care now");
    expect(screen.getByRole("link", { name: "Call 112 now" })).toHaveAttribute("href", "tel:112");
    fireEvent.click(screen.getByRole("button", { name: "I understand, edit my text" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Review symptoms" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Seek emergency care now");
  });
  it("screens red flags typed into other fields, with Tele-MANAS for suicidal text", () => {
    mount(); fireEvent.change(screen.getByLabelText("Describe your symptoms"), { target: { value: "Feeling very low since weeks" } });
    fireEvent.change(screen.getByLabelText("Medical history (optional)"), { target: { value: "I want to end my life" } });
    expect(screen.getByRole("alertdialog")).toHaveTextContent("14416");
    expect(screen.getByRole("link", { name: "Call Tele-MANAS 14416" })).toHaveAttribute("href", "tel:14416");
    expect(reviewHealthIntake).not.toHaveBeenCalled();
  });
});
