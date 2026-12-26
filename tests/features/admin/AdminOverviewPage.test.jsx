import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import AdminOverviewPage from "@/features/admin/pages/AdminOverviewPage";

// FE-9.1.5 + UI23: until FE-9.2 the /admin index is a placeholder page in the admin
// type system (Bricolage headings, Instrument Sans body inherited from the layout).
describe("FE-9.1 AdminOverviewPage placeholder", () => {
  it("shows the Overview heading and the placeholder panel without fetching anything", () => {
    render(
      <LanguageProvider>
        <AdminOverviewPage />
      </LanguageProvider>
    );

    const heading = screen.getByRole("heading", { level: 1, name: "Overview" });
    expect(heading.className).toContain("font-display");
    expect(screen.getByText("Dashboard coming soon").className).toContain("font-display");
    expect(screen.getByText(/overview will show/i)).toBeTruthy();
  });
});
