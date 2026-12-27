import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMemoryRouter,
  MemoryRouter,
  Route,
  RouterProvider,
  Routes,
  useLocation,
} from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import { formatShortDate, formatTime } from "@/lib/format";
import AdminReportsPage from "@/features/admin/pages/AdminReportsPage";

const mocks = vi.hoisted(() => ({ useAdminReports: vi.fn() }));

vi.mock("@/features/admin/hooks/useAdminReports", () => ({
  default: mocks.useAdminReports,
}));

// Backend GET /api/admin/reports row (AdminReportSummaryResource, BE-5.6.1).
const report = (overrides) => ({
  id: 1,
  reportable_type: "produce",
  reportable_id: 12,
  reported_user_id: 7,
  reporter_id: 3,
  reason: "spam",
  details: null,
  status: "pending_ai",
  created_at: "2026-12-26T10:00:00+00:00",
  ai_verdict: null,
  ai_severity: null,
  ai_confidence: null,
  ai_recommendation: null,
  ai_summary: null,
  related_count: 0,
  decision: null,
  decided_at: null,
  ...overrides,
});

const ROWS = [
  report({
    id: 51,
    reportable_type: "produce",
    reportable_id: 12,
    reported_user_id: 7,
    reporter_id: 3,
    reason: "scam_fraud",
    status: "ai_reviewed",
    created_at: "2026-12-26T10:00:00+00:00",
    ai_verdict: "violation",
    ai_severity: "high",
    ai_confidence: 0.92,
    related_count: 2,
  }),
  report({
    id: 50,
    reportable_type: "message",
    reportable_id: 99,
    reported_user_id: 8,
    reporter_id: 4,
    reason: "harassment_abuse",
    status: "resolved",
    created_at: "2026-12-25T08:30:00+00:00",
    ai_verdict: "unclear",
    ai_severity: "medium",
    ai_confidence: 0.64,
    decision: "warn_user",
    decided_at: "2026-12-25T12:00:00+00:00",
    related_count: 1,
  }),
  report({
    id: 49,
    reportable_type: "equipment",
    reportable_id: 204,
    reported_user_id: 11,
    reporter_id: 5,
    reason: "fake_misleading",
    status: "pending_ai",
    created_at: "2026-12-24T18:45:00+00:00",
  }),
  report({
    id: 48,
    reportable_type: "blog",
    reportable_id: 31,
    reported_user_id: 12,
    reporter_id: 6,
    reason: "other",
    status: "resolved",
    created_at: "2026-12-23T09:15:00+00:00",
    ai_verdict: "no_violation",
    ai_severity: "low",
    ai_confidence: 0.88,
    decision: "no_action",
    related_count: 0,
  }),
];

const PAGINATION = { current_page: 1, per_page: 20, total: 43, last_page: 3 };

const success = (data = ROWS, pagination = PAGINATION) => ({
  status: "success",
  data,
  pagination,
  error: null,
  retry: vi.fn(),
});

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function renderPage(entry = "/admin/reports") {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[entry]}>
        <LocationProbe />
        <Routes>
          <Route path="/admin/reports" element={<AdminReportsPage />} />
          <Route
            path="/admin/reports/:id"
            element={<div data-testid="report-detail-page">Report detail</div>}
          />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

function renderRouter(initialEntries, initialIndex = 0) {
  const router = createMemoryRouter(
    [
      { path: "/admin/reports", element: <AdminReportsPage /> },
      {
        path: "/admin/reports/:id",
        element: <div data-testid="report-detail-page">Report detail</div>,
      },
    ],
    { initialEntries, initialIndex }
  );
  render(
    <LanguageProvider>
      <RouterProvider router={router} />
    </LanguageProvider>
  );
  return router;
}

const currentLocation = () => screen.getByTestId("location").textContent;
const lastQuery = () => mocks.useAdminReports.mock.calls.at(-1)[0];
const queuePanel = () =>
  screen.getByRole("heading", { level: 2, name: "Report queue" }).closest("section");
const rowLinks = () => within(within(queuePanel()).getByRole("list")).getAllByRole("link");

// FE-9.3.2 / UI18: /admin/reports lists reports from GET /api/admin/reports with status, type
// and AI verdict filters and pagination synced to the URL query; rows link to the detail page.
describe("FE-9.3 AdminReportsPage", () => {
  beforeEach(() => {
    mocks.useAdminReports.mockReset();
  });

  it("shows the heading, the three filter selects with every enum option and a loading skeleton", () => {
    mocks.useAdminReports.mockReturnValue({
      status: "loading",
      data: null,
      pagination: null,
      error: null,
      retry: vi.fn(),
    });
    renderPage();

    const heading = screen.getByRole("heading", { level: 1, name: "Reports" });
    expect(heading.className).toContain("font-display");
    expect(
      screen.getByText("Review reports on messages, listings and blog posts.")
    ).toBeTruthy();

    const optionsOf = (label) =>
      Array.from(screen.getByLabelText(label).options).map((option) => [
        option.value,
        option.textContent,
      ]);

    expect(optionsOf("Status")).toEqual([
      ["", "All statuses"],
      ["pending_ai", "Pending AI"],
      ["ai_reviewed", "AI reviewed"],
      ["ai_failed", "AI failed"],
      ["resolved", "Resolved"],
    ]);
    expect(optionsOf("Report type")).toEqual([
      ["", "All report types"],
      ["message", "Message"],
      ["produce", "Produce listing"],
      ["equipment", "Equipment listing"],
      ["blog", "Blog post"],
    ]);
    expect(optionsOf("AI verdict")).toEqual([
      ["", "All AI verdicts"],
      ["violation", "Violation"],
      ["unclear", "Unclear"],
      ["no_violation", "No violation"],
    ]);

    const loading = screen.getByRole("status");
    expect(loading.getAttribute("aria-busy")).toBe("true");
    expect(loading.textContent).toContain("Loading reports");
    expect(loading.querySelector(".animate-pulse")).toBeTruthy();
    expect(within(queuePanel()).queryByRole("list")).toBeNull();
    expect(lastQuery()).toEqual({ status: "", type: "", verdict: "", page: 1 });
  });

  it("sends the filters and page from the URL to the hook and selects them in the form", () => {
    mocks.useAdminReports.mockReturnValue(
      success(ROWS, { ...PAGINATION, current_page: 2 })
    );
    renderPage("/admin/reports?status=ai_failed&type=produce&verdict=violation&page=2");

    expect(lastQuery()).toEqual({
      status: "ai_failed",
      type: "produce",
      verdict: "violation",
      page: 2,
    });
    expect(screen.getByLabelText("Status").value).toBe("ai_failed");
    expect(screen.getByLabelText("Report type").value).toBe("produce");
    expect(screen.getByLabelText("AI verdict").value).toBe("violation");

    expect(screen.getByText("43 matching reports, newest first")).toBeTruthy();
    expect(screen.getByText("Page 2 of 3")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy();
  });

  it("ignores unknown filter values and a bad page in the URL", () => {
    mocks.useAdminReports.mockReturnValue(success());
    renderPage("/admin/reports?status=bogus&type=nope&verdict=maybe&page=0");

    expect(lastQuery()).toEqual({ status: "", type: "", verdict: "", page: 1 });
    expect(screen.getByLabelText("Status").value).toBe("");
    expect(screen.getByLabelText("Report type").value).toBe("");
    expect(screen.getByLabelText("AI verdict").value).toBe("");
    expect(screen.getByText("43 reports, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 3")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("renders every row field and links each row to its report detail page", async () => {
    mocks.useAdminReports.mockReturnValue(success());
    renderPage();

    const rows = rowLinks();
    expect(rows).toHaveLength(4);

    // Row 1: AI reviewed, violation / high / 92%, no decision yet, 2 related reports.
    const first = rows[0];
    expect(first.getAttribute("href")).toBe("/admin/reports/51");
    expect(first.textContent).toContain("Produce listing #12");
    expect(first.textContent).toContain("Report #51");
    expect(first.textContent).toContain("Reported user #7");
    expect(first.textContent).toContain("Reporter #3");
    expect(first.textContent).toContain("Scam or fraud");
    expect(first.textContent).toContain("AI reviewed");
    expect(within(first).getByText("Violation")).toBeTruthy();
    expect(within(first).getByText("High")).toBeTruthy();
    expect(within(first).getByText("92%")).toBeTruthy();
    expect(within(first).getByText("2")).toBeTruthy();
    expect(within(first).getByText("—")).toBeTruthy();
    const firstTime = first.querySelector("time");
    expect(firstTime.getAttribute("datetime")).toBe("2026-12-26T10:00:00+00:00");
    expect(firstTime.textContent).toContain(formatShortDate("2026-12-26T10:00:00+00:00"));
    expect(firstTime.textContent).toContain(formatTime("2026-12-26T10:00:00+00:00"));

    // Row 2: resolved message report with a warn_user decision and unclear AI review.
    const second = rows[1];
    expect(second.getAttribute("href")).toBe("/admin/reports/50");
    expect(second.textContent).toContain("Message #99");
    expect(second.textContent).toContain("Reported user #8");
    expect(second.textContent).toContain("Reporter #4");
    expect(second.textContent).toContain("Harassment or abuse");
    expect(second.textContent).toContain("Resolved");
    expect(within(second).getByText("Unclear")).toBeTruthy();
    expect(within(second).getByText("Medium")).toBeTruthy();
    expect(within(second).getByText("64%")).toBeTruthy();
    expect(within(second).getByText("Warn user")).toBeTruthy();
    expect(within(second).getByText("1")).toBeTruthy();

    // Row 3: pending AI, no AI report and no decision yet.
    const third = rows[2];
    expect(third.getAttribute("href")).toBe("/admin/reports/49");
    expect(third.textContent).toContain("Equipment listing #204");
    expect(third.textContent).toContain("Fake or misleading");
    expect(third.textContent).toContain("Pending AI");
    expect(within(third).getAllByText("—")).toHaveLength(2);
    expect(within(third).getByText("0")).toBeTruthy();

    // Row 4: no violation, no action decision.
    const fourth = rows[3];
    expect(fourth.getAttribute("href")).toBe("/admin/reports/48");
    expect(fourth.textContent).toContain("Blog post #31");
    expect(fourth.textContent).toContain("Something else");
    expect(within(fourth).getByText("No violation")).toBeTruthy();
    expect(within(fourth).getByText("Low")).toBeTruthy();
    expect(within(fourth).getByText("88%")).toBeTruthy();
    expect(within(fourth).getByText("No action")).toBeTruthy();

    fireEvent.click(first);
    expect(await screen.findByTestId("report-detail-page")).toBeTruthy();
    expect(currentLocation()).toBe("/admin/reports/51");
  });

  it("writes filter changes to the URL, resets to page 1 and refetches; Clear filters clears them", async () => {
    mocks.useAdminReports.mockReturnValue(success());
    renderPage("/admin/reports?status=ai_failed&page=3");

    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "resolved" } });
    await waitFor(() => expect(currentLocation()).toBe("/admin/reports?status=resolved"));
    expect(lastQuery()).toEqual({ status: "resolved", type: "", verdict: "", page: 1 });

    fireEvent.change(screen.getByLabelText("Report type"), { target: { value: "blog" } });
    await waitFor(() =>
      expect(currentLocation()).toBe("/admin/reports?status=resolved&type=blog")
    );
    expect(lastQuery()).toEqual({ status: "resolved", type: "blog", verdict: "", page: 1 });

    fireEvent.change(screen.getByLabelText("AI verdict"), { target: { value: "violation" } });
    await waitFor(() =>
      expect(currentLocation()).toBe(
        "/admin/reports?status=resolved&type=blog&verdict=violation"
      )
    );
    expect(lastQuery()).toEqual({
      status: "resolved",
      type: "blog",
      verdict: "violation",
      page: 1,
    });

    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "" } });
    await waitFor(() =>
      expect(currentLocation()).toBe("/admin/reports?type=blog&verdict=violation")
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(currentLocation()).toBe("/admin/reports"));
    expect(lastQuery()).toEqual({ status: "", type: "", verdict: "", page: 1 });
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("pages through the URL, keeps the active filters and disables Previous / Next at the ends", async () => {
    mocks.useAdminReports.mockImplementation((filters) =>
      success(ROWS, { ...PAGINATION, current_page: filters.page })
    );
    renderPage("/admin/reports?type=produce&page=2");

    const previous = () => screen.getByRole("button", { name: "Previous" });
    const next = () => screen.getByRole("button", { name: "Next" });

    expect(screen.getByText("Page 2 of 3")).toBeTruthy();
    expect(previous().disabled).toBe(false);
    expect(next().disabled).toBe(false);

    fireEvent.click(next());
    await waitFor(() =>
      expect(currentLocation()).toBe("/admin/reports?type=produce&page=3")
    );
    expect(lastQuery()).toEqual({ status: "", type: "produce", verdict: "", page: 3 });
    expect(screen.getByText("Page 3 of 3")).toBeTruthy();
    expect(next().disabled).toBe(true);
    expect(previous().disabled).toBe(false);

    fireEvent.click(previous());
    await waitFor(() =>
      expect(currentLocation()).toBe("/admin/reports?type=produce&page=2")
    );
    expect(lastQuery()).toEqual({ status: "", type: "produce", verdict: "", page: 2 });

    fireEvent.click(previous());
    await waitFor(() => expect(currentLocation()).toBe("/admin/reports?type=produce"));
    expect(lastQuery()).toEqual({ status: "", type: "produce", verdict: "", page: 1 });
    expect(screen.getByText("Page 1 of 3")).toBeTruthy();
    expect(previous().disabled).toBe(true);
    expect(next().disabled).toBe(false);
  });

  it("clamps an out-of-range page to the last valid page with replace and refetches it", async () => {
    mocks.useAdminReports.mockImplementation((filters) =>
      filters.page > 1
        ? success([], { current_page: filters.page, per_page: 20, total: 12, last_page: 1 })
        : success(
            Array.from({ length: 12 }, (_, index) => report({ id: 300 - index })),
            { current_page: 1, per_page: 20, total: 12, last_page: 1 }
          )
    );
    const router = renderRouter(
      ["/admin/reports", "/admin/reports?status=resolved&page=2"],
      1
    );

    expect(mocks.useAdminReports.mock.calls[0][0]).toEqual({
      status: "resolved",
      type: "",
      verdict: "",
      page: 2,
    });

    await waitFor(() =>
      expect(router.state.location.search).toBe("?status=resolved")
    );
    expect(lastQuery()).toEqual({ status: "resolved", type: "", verdict: "", page: 1 });
    expect(screen.queryByText("No reports match these filters.")).toBeNull();
    expect(rowLinks()).toHaveLength(12);
    expect(screen.getByText("12 matching reports, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 1")).toBeTruthy();

    // The out-of-range entry was replaced (not pushed): Back returns to the earlier page.
    await act(async () => {
      await router.navigate(-1);
    });
    expect(router.state.location.pathname + router.state.location.search).toBe(
      "/admin/reports"
    );
  });

  it("clamps to a later last page, keeping the active filters in the URL", async () => {
    const threeRows = [report({ id: 3 }), report({ id: 2 }), report({ id: 1 })];
    mocks.useAdminReports.mockImplementation((filters) =>
      filters.page > 3
        ? success([], { current_page: filters.page, per_page: 20, total: 43, last_page: 3 })
        : success(threeRows, {
            current_page: filters.page,
            per_page: 20,
            total: 43,
            last_page: 3,
          })
    );
    const router = renderRouter(["/admin/reports?type=produce&page=6"]);

    await waitFor(() =>
      expect(router.state.location.search).toBe("?type=produce&page=3")
    );
    expect(lastQuery()).toEqual({ status: "", type: "produce", verdict: "", page: 3 });
    expect(rowLinks()).toHaveLength(3);
    expect(screen.getByText("43 matching reports, newest first")).toBeTruthy();
    expect(screen.getByText("Page 3 of 3")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Next" }).disabled).toBe(true);
  });

  it("keeps the filtered empty state and URL when the filter matches no reports at all", () => {
    mocks.useAdminReports.mockReturnValue(
      success([], { current_page: 2, per_page: 20, total: 0, last_page: 1 })
    );
    renderPage("/admin/reports?status=ai_failed&verdict=violation&page=2");

    expect(screen.getByText("No reports match these filters.")).toBeTruthy();
    expect(currentLocation()).toBe(
      "/admin/reports?status=ai_failed&verdict=violation&page=2"
    );
    expect(mocks.useAdminReports).toHaveBeenCalledTimes(1);
    expect(lastQuery()).toEqual({
      status: "ai_failed",
      type: "",
      verdict: "violation",
      page: 2,
    });
  });

  it("shows the unfiltered and filtered empty states, with singular counts for one report", () => {
    mocks.useAdminReports.mockReturnValue(
      success([], { current_page: 1, per_page: 20, total: 0, last_page: 1 })
    );
    const plain = renderPage();
    expect(screen.getByText("No reports yet.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
    plain.unmount();

    mocks.useAdminReports.mockReturnValue(
      success([ROWS[0]], { current_page: 1, per_page: 20, total: 1, last_page: 1 })
    );
    const single = renderPage("/admin/reports?verdict=violation");
    expect(screen.getByText("1 matching report, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 1")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Previous" }).disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Next" }).disabled).toBe(true);
    single.unmount();

    mocks.useAdminReports.mockReturnValue(
      success([], { current_page: 1, per_page: 20, total: 0, last_page: 1 })
    );
    renderPage("/admin/reports?status=resolved");
    expect(screen.getByText("No reports match these filters.")).toBeTruthy();
    expect(screen.queryByText("No reports yet.")).toBeNull();
  });

  it("shows the API error message with a retry button and falls back to the generic copy", () => {
    const retry = vi.fn();
    mocks.useAdminReports.mockReturnValue({
      status: "error",
      data: null,
      pagination: null,
      error: {
        response: { status: 500, data: { error: "Report queue is unavailable." } },
      },
      retry,
    });
    const errorView = renderPage();

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Report queue is unavailable.");
    expect(alert.className).toContain("bg-red-50");
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(within(queuePanel()).queryByRole("list")).toBeNull();
    expect(screen.queryByText("Page 1 of 3")).toBeNull();
    errorView.unmount();

    mocks.useAdminReports.mockReturnValue({
      status: "error",
      data: null,
      pagination: null,
      error: new Error("offline"),
      retry: vi.fn(),
    });
    renderPage();
    expect(screen.getByRole("alert").textContent).toContain(
      "Couldn't load reports. Please try again."
    );
  });

  it("keeps the admin card, 13px gray-600 helper text and tabular figures", () => {
    mocks.useAdminReports.mockReturnValue(success());
    renderPage();

    const panel = queuePanel();
    for (const cls of ["rounded-2xl", "border", "border-gray-200", "bg-surface", "shadow-lg"]) {
      expect(panel.className).toContain(cls);
    }

    const meta = screen.getByText("43 reports, newest first");
    expect(meta.className).toContain("text-[13px]");
    expect(meta.className).toContain("leading-5");
    expect(meta.className).toContain("text-gray-600");
    expect(meta.className).toContain("tabular-nums");

    const first = rowLinks()[0];
    expect(first.className).toContain("tabular-nums");
    const label = within(first).getByText("Reason");
    expect(label.className).toContain("text-[13px]");
    expect(label.className).toContain("text-gray-600");
    const related = within(first).getByText("2");
    expect(related.className).toContain("tabular-nums");
    const reportId = within(first).getByText("Report #51");
    expect(reportId.className).toContain("text-[13px]");
    expect(reportId.className).toContain("text-gray-600");
  });

  it("shows raw fallbacks for unknown enum values and renders null confidence without a percent", () => {
    mocks.useAdminReports.mockReturnValue(
      success([
        report({
          id: 7,
          status: "mystery_status",
          decision: "mystery_decision",
          ai_verdict: "mystery_verdict",
          ai_severity: null,
          ai_confidence: null,
          related_count: 3,
        }),
      ])
    );
    renderPage();

    const row = rowLinks()[0];
    expect(row.textContent).toContain("mystery_status");
    expect(row.textContent).toContain("mystery_decision");
    expect(row.textContent).toContain("mystery_verdict");
    expect(row.textContent).not.toContain("NaN");
    expect(row.textContent).not.toContain("undefined");
    expect(within(row).getByText("3")).toBeTruthy();
  });
});
