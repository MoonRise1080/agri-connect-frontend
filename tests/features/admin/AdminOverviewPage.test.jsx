import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import { ThemeContext } from "@/context/themeContext";
import { formatDateTime, formatShortDate } from "@/lib/format";
import AdminOverviewPage from "@/features/admin/pages/AdminOverviewPage";
import { xTickLabelInterval } from "@/features/admin/chartTicks";

const mocks = vi.hoisted(() => ({ useAdminStats: vi.fn(), lineCharts: [] }));

vi.mock("@/features/admin/hooks/useAdminStats", () => ({ default: mocks.useAdminStats }));
// jsdom has no SVG layout for MUI X Charts: capture the props the page passes to each chart.
vi.mock("@mui/x-charts", () => ({
  LineChart: (props) => {
    mocks.lineCharts.push(props);
    return (
      <div
        data-testid="line-chart"
        data-series={JSON.stringify(
          props.series.map((s) => ({
            label: s.label,
            data: s.data,
            color: s.color,
            area: Boolean(s.area),
          }))
        )}
        data-x={JSON.stringify(props.xAxis?.[0]?.data ?? [])}
      />
    );
  },
}));

// Backend GET /api/admin/stats shape (BE-9.2): 30 zero-filled daily buckets, newest first.
const COUNTS = {
  users: { 0: 2, 29: 3 },
  produce: { 5: 2, 29: 1 },
  equipment: { 10: 1 },
  blog: { 11: 3 },
  reports_created: { 2: 1, 29: 5 },
  reports_resolved: { 4: 2, 28: 1 },
  contact_reveals: { 3: 1, 29: 4 },
};

function isoDay(offset) {
  return new Date(Date.UTC(2026, 10, 27 + offset)).toISOString().slice(0, 10);
}

function series(name) {
  return Array.from({ length: 30 }, (_, index) => ({
    date: isoDay(index),
    count: COUNTS[name][index] ?? 0,
  }));
}

function expectedData(name) {
  return Array.from({ length: 30 }, (_, index) => COUNTS[name][index] ?? 0);
}

function zeroSeries() {
  return Array.from({ length: 30 }, (_, index) => ({ date: isoDay(index), count: 0 }));
}

const report = (overrides) => ({
  id: 1,
  reportable_type: "produce",
  reportable_id: 1,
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

const userRow = (overrides) => ({
  id: 21,
  name: "Sadia Akter",
  avatar_url: null,
  district: "Khulna",
  member_since: "2026-12-26T09:00:00+00:00",
  email: "sadia@example.com",
  phone: "+8801711111111",
  nid_masked: "********1111",
  has_nid: true,
  role: "user",
  suspended_at: null,
  last_active_at: null,
  created_at: "2026-12-26T09:00:00+00:00",
  produce_count: 0,
  equipment_count: 0,
  blog_count: 0,
  reports_filed_count: 0,
  reports_against_count: 0,
  contact_reveals_given_count: 0,
  contact_reveals_received_count: 0,
  ...overrides,
});

function makeStats() {
  return {
    summary: {
      users_total: 1240,
      users_new_30d: 5,
      users_active_30d: 87,
      produce_total: 42,
      equipment_total: 18,
      blog_total: 33,
      suspended_total: 4,
      reports: { pending_ai: 2, ai_reviewed: 3, ai_failed: 1, resolved: 14 },
      reports_resolved_30d: 3,
      contact_reveals_total: 210,
      contact_reveals_30d: 5,
      jobs_pending: 2,
      jobs_failed: 1,
    },
    series: {
      users: series("users"),
      produce: series("produce"),
      equipment: series("equipment"),
      blog: series("blog"),
      reports_created: series("reports_created"),
      reports_resolved: series("reports_resolved"),
      contact_reveals: series("contact_reveals"),
    },
    queue: {
      jobs_pending: 2,
      jobs_failed: 1,
      pending_ai: 2,
      ai_failed: 1,
      needs_attention: 3,
      oldest_pending_ai_at: "2026-12-10T09:00:00+00:00",
    },
    recent: {
      reports: [
        report({
          id: 51,
          reportable_type: "produce",
          reportable_id: 12,
          reason: "scam_fraud",
          status: "pending_ai",
          created_at: "2026-12-26T10:00:00+00:00",
          related_count: 2,
        }),
        report({
          id: 47,
          reportable_type: "message",
          reportable_id: 99,
          reason: "harassment_abuse",
          status: "ai_failed",
          created_at: "2026-12-25T08:30:00+00:00",
        }),
      ],
      users: [
        userRow(),
        userRow({
          id: 22,
          name: "Tanvir Hasan",
          avatar_url: "https://example.test/tanvir.jpg",
          district: "Sylhet",
          email: "tanvir@example.com",
          created_at: "2026-12-24T12:00:00+00:00",
        }),
      ],
    },
  };
}

function makeZeroStats() {
  return {
    summary: {
      users_total: 0,
      users_new_30d: 0,
      users_active_30d: 0,
      produce_total: 0,
      equipment_total: 0,
      blog_total: 0,
      suspended_total: 0,
      reports: { pending_ai: 0, ai_reviewed: 0, ai_failed: 0, resolved: 0 },
      reports_resolved_30d: 0,
      contact_reveals_total: 0,
      contact_reveals_30d: 0,
      jobs_pending: 0,
      jobs_failed: 0,
    },
    series: {
      users: zeroSeries(),
      produce: zeroSeries(),
      equipment: zeroSeries(),
      blog: zeroSeries(),
      reports_created: zeroSeries(),
      reports_resolved: zeroSeries(),
      contact_reveals: zeroSeries(),
    },
    queue: {
      jobs_pending: 0,
      jobs_failed: 0,
      pending_ai: 0,
      ai_failed: 0,
      needs_attention: 0,
      oldest_pending_ai_at: null,
    },
    recent: { reports: [], users: [] },
  };
}

function renderPage({ theme = "light" } = {}) {
  return render(
    <ThemeContext.Provider value={{ theme, toggleTheme: vi.fn() }}>
      <LanguageProvider>
        <MemoryRouter>
          <AdminOverviewPage />
        </MemoryRouter>
      </LanguageProvider>
    </ThemeContext.Provider>
  );
}

const hookState = (data) => ({ status: "success", data, error: null, retry: vi.fn() });
const panelOf = (heading) => screen.getByRole("heading", { level: 2, name: heading }).closest("section");

// FE-9.2.3 / UI17 + UI23: /admin overview dashboard from GET /api/admin/stats.
describe("FE-9.2 AdminOverviewPage", () => {
  beforeEach(() => {
    mocks.useAdminStats.mockReset();
    mocks.lineCharts.length = 0;
  });

  it("shows the Bricolage heading and a loading skeleton while the stats load", () => {
    mocks.useAdminStats.mockReturnValue({
      status: "loading",
      data: null,
      error: null,
      retry: vi.fn(),
    });
    renderPage();

    const heading = screen.getByRole("heading", { level: 1, name: "Overview" });
    expect(heading.className).toContain("font-display");
    expect(
      screen.getByText("A live snapshot of AgriConnect activity and moderation.")
    ).toBeTruthy();

    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-busy")).toBe("true");
    expect(status.textContent).toContain("Loading the dashboard");
    expect(status.querySelector(".animate-pulse")).toBeTruthy();
    expect(status.querySelector(".shadow-lg")).toBeTruthy();

    expect(screen.queryByRole("heading", { level: 2, name: "Queue health" })).toBeNull();
    expect(screen.queryByTestId("line-chart")).toBeNull();
  });

  it("renders queue health: needs-attention total, the four report statuses, jobs and the oldest pending AI time", () => {
    mocks.useAdminStats.mockReturnValue(hookState(makeStats()));
    renderPage();

    const queue = panelOf("Queue health");
    expect(queue).toBeTruthy();

    const attention = within(queue).getByTestId("queue-attention");
    expect(attention.textContent.replace(/\s+/g, " ").trim()).toContain("3 Need attention");
    expect(attention.textContent).toContain("Pending AI or failed AI reports");

    const row = (label) => within(queue).getByText(label).closest("div");
    expect(row("Pending AI").textContent.replace(/\s+/g, " ").trim()).toBe("Pending AI2");
    expect(row("AI reviewed").textContent.replace(/\s+/g, " ").trim()).toBe("AI reviewed3");
    expect(row("AI failed").textContent.replace(/\s+/g, " ").trim()).toBe("AI failed1");
    expect(row("Resolved").textContent.replace(/\s+/g, " ").trim()).toBe("Resolved14");
    expect(row("Pending jobs").textContent.replace(/\s+/g, " ").trim()).toBe("Pending jobs2");
    expect(row("Failed jobs").textContent.replace(/\s+/g, " ").trim()).toBe("Failed jobs1");
    expect(row("Oldest pending AI").textContent).toContain(
      formatDateTime("2026-12-10T09:00:00+00:00")
    );

    const link = within(queue).getByRole("link", { name: "Open reports" });
    expect(link.getAttribute("href")).toBe("/admin/reports");
  });

  it("renders the summary numbers with formatted counts, period comparisons and content totals", () => {
    mocks.useAdminStats.mockReturnValue(hookState(makeStats()));
    renderPage();

    const summary = panelOf("At a glance");

    expect(within(summary).getByText("Total users")).toBeTruthy();
    expect(within(summary).getByText("1,240")).toBeTruthy();
    expect(within(summary).getByText("5 new, 87 active in the last 30 days")).toBeTruthy();

    expect(within(summary).getByText("Suspended accounts")).toBeTruthy();
    expect(within(summary).getByText("4")).toBeTruthy();

    expect(within(summary).getByText("Reports resolved")).toBeTruthy();
    expect(within(summary).getByText("3")).toBeTruthy();
    expect(within(summary).getByText("In the last 30 days")).toBeTruthy();

    expect(within(summary).getByText("Contact reveals")).toBeTruthy();
    expect(within(summary).getByText("210")).toBeTruthy();
    expect(within(summary).getByText("5 in the last 30 days")).toBeTruthy();

    expect(within(summary).getByText("Listings and posts")).toBeTruthy();
    expect(within(summary).getByText("Produce listings")).toBeTruthy();
    expect(within(summary).getByText("42")).toBeTruthy();
    expect(within(summary).getByText("Equipment listings")).toBeTruthy();
    expect(within(summary).getByText("18")).toBeTruthy();
    expect(within(summary).getByText("Blog posts")).toBeTruthy();
    expect(within(summary).getByText("33")).toBeTruthy();
  });

  it("styles panels with a 1px gray-200 border and soft shadow, 13px darker helper text and tabular figures", () => {
    mocks.useAdminStats.mockReturnValue(hookState(makeStats()));
    renderPage();

    const queue = panelOf("Queue health");
    const summary = panelOf("At a glance");
    for (const panel of [queue, summary]) {
      for (const cls of ["rounded-2xl", "border", "border-gray-200", "bg-surface", "shadow-lg"]) {
        expect(panel.className).toContain(cls);
      }
    }

    // Panel meta and the queue hint: 13px minimum, gray-600 (a bit darker than gray-500).
    const queueHint = within(queue).getByText(
      "Reports waiting on AI or an admin, plus background jobs."
    );
    expect(queueHint.className).toContain("text-[13px]");
    expect(queueHint.className).toContain("leading-5");
    expect(queueHint.className).toContain("text-gray-600");
    const attentionHint = within(queue).getByText(
      "Pending AI or failed AI reports are waiting on a decision."
    );
    expect(attentionHint.className).toContain("text-[13px]");
    expect(attentionHint.className).toContain("leading-5");

    // Stat labels, values and meta notes.
    const usersLabel = within(summary).getByText("Total users");
    expect(usersLabel.className).toContain("text-gray-700");
    const usersValue = within(summary).getByText("1,240");
    expect(usersValue.className).toContain("tabular-nums");
    const usersMeta = within(summary).getByText("5 new, 87 active in the last 30 days");
    expect(usersMeta.className).toContain("text-[13px]");
    expect(usersMeta.className).toContain("leading-5");
    expect(usersMeta.className).toContain("text-gray-600");
    expect(usersMeta.className).toContain("tabular-nums");

    // Queue rows keep counts and dates in tabular figures.
    const pendingJobs = within(queue).getByText("Pending jobs").closest("div");
    expect(pendingJobs.querySelector("dd").className).toContain("tabular-nums");
    const attention = within(queue).getByTestId("queue-attention");
    expect(attention.className).toContain("tabular-nums");

    // List rows: secondary text is 13px gray-600, and the link rows use tabular figures.
    const reports = panelOf("Latest reports");
    const reason = within(reports).getByText("Scam or fraud");
    expect(reason.className).toContain("text-[13px]");
    expect(reason.className).toContain("text-gray-600");
    const reportRow = within(reports).getByRole("link", { name: /Produce listing #12/ });
    expect(reportRow.className).toContain("tabular-nums");
    const reportDate = reportRow.querySelector("time");
    expect(reportDate.className).toContain("text-[13px]");
    expect(reportDate.className).toContain("text-gray-600");

    const users = panelOf("Newest users");
    const district = within(users).getByText("Khulna");
    expect(district.className).toContain("text-[13px]");
    expect(district.className).toContain("text-gray-600");
    const userRow = within(users).getByRole("link", { name: /Sadia Akter/ });
    expect(userRow.className).toContain("tabular-nums");
    expect(userRow.textContent).toContain("Joined");
  });

  it("passes the backend 30-day series to four charts with the planned labels, colours and legends", () => {
    const { container } = renderPageWithStats();

    expect(screen.getAllByTestId("line-chart")).toHaveLength(4);

    const chartNode = (id) =>
      container.querySelector(`[data-testid="admin-chart"][data-chart="${id}"] [data-testid="line-chart"]`);
    const chartSeries = (id) => JSON.parse(chartNode(id).dataset.series);
    const chartAxis = (id) => JSON.parse(chartNode(id).dataset.x);

    // Single-series area charts: signups (green) and contact reveals (sky).
    expect(chartSeries("signups")).toEqual([
      { label: "New signups", data: expectedData("users"), color: "#16a34a", area: true },
    ]);
    expect(chartSeries("reveals")).toEqual([
      { label: "Contact reveals", data: expectedData("contact_reveals"), color: "#0ea5e9", area: true },
    ]);

    // Multi-series line charts: listings created (produce / equipment / blog) and reports.
    expect(chartSeries("listings")).toEqual([
      { label: "Produce", data: expectedData("produce"), color: "#16a34a", area: false },
      { label: "Equipment", data: expectedData("equipment"), color: "#f59e0b", area: false },
      { label: "Blog", data: expectedData("blog"), color: "#0ea5e9", area: false },
    ]);
    expect(chartSeries("reports")).toEqual([
      { label: "Created", data: expectedData("reports_created"), color: "#f59e0b", area: false },
      { label: "Resolved", data: expectedData("reports_resolved"), color: "#16a34a", area: false },
    ]);

    // 30 daily labels formatted as "27 Nov" … "26 Dec".
    for (const id of ["signups", "listings", "reports", "reveals"]) {
      const axis = chartAxis(id);
      expect(axis, id).toHaveLength(30);
      expect(axis[0], id).toBe("27 Nov");
      expect(axis[29], id).toBe("26 Dec");
    }

    // Panel titles, period metas and hand-built legends (charts hide the MUI legend).
    const signups = panelOf("New signups");
    expect(within(signups).getByText("5 in the last 30 days")).toBeTruthy();
    expect(within(signups).getByTestId("admin-chart").dataset.chart).toBe("signups");
    expect(within(signups).queryByRole("listitem")).toBeNull();

    const listings = panelOf("Listings created");
    expect(within(listings).getByText("7 in the last 30 days")).toBeTruthy();
    expect(within(listings).getAllByRole("listitem").map((item) => item.textContent.trim())).toEqual([
      "Produce",
      "Equipment",
      "Blog",
    ]);
    const legend = within(listings).getAllByRole("listitem")[0].closest("ul");
    expect(legend.className).toContain("text-[13px]");
    expect(legend.className).toContain("leading-5");
    expect(legend.className).toContain("text-gray-600");

    const reports = panelOf("Reports");
    expect(within(reports).getByText("6 created, 3 resolved in the last 30 days")).toBeTruthy();
    expect(within(reports).getAllByRole("listitem").map((item) => item.textContent.trim())).toEqual([
      "Created",
      "Resolved",
    ]);

    const reveals = panelOf("Contact reveals");
    expect(within(reveals).getByText("5 in the last 30 days")).toBeTruthy();
    expect(within(reveals).getByTestId("admin-chart").dataset.chart).toBe("reveals");
  });

  it("uses light and dark gray-600 axis colours, 13px tabular ticks and hides the MUI legend", () => {
    mocks.useAdminStats.mockReturnValue(hookState(makeStats()));

    const lightView = renderPage({ theme: "light" });
    expect(mocks.lineCharts).toHaveLength(4);
    const expectedTicks = { fill: "#4b5563", fontSize: 13, fontVariantNumeric: "tabular-nums" };
    for (const props of mocks.lineCharts) {
      expect(props.hideLegend).toBe(true);
      expect(props.xAxis[0].tickLabelStyle).toEqual(expectedTicks);
      expect(props.yAxis[0].tickLabelStyle).toEqual(expectedTicks);
      expect(props.sx["& .MuiChartsGrid-line"].stroke).toBe("#e5e7eb");
      // Room for the last 13px x-axis label ("26 Dec") on the right edge, and soft area fills.
      expect(props.margin.right).toBeGreaterThanOrEqual(26);
      expect(props.sx["& .MuiAreaElement-root"]).toEqual({ fillOpacity: 0.18 });
      expect(props.series.every((s) => s.showMark === false)).toBe(true);
    }
    lightView.unmount();
    mocks.lineCharts.length = 0;

    renderPage({ theme: "dark" });
    expect(mocks.lineCharts).toHaveLength(4);
    for (const props of mocks.lineCharts) {
      expect(props.xAxis[0].tickLabelStyle).toEqual({
        fill: "#c0c7d0",
        fontSize: 13,
        fontVariantNumeric: "tabular-nums",
      });
      expect(props.yAxis[0].tickLabelStyle.fill).toBe("#c0c7d0");
      expect(props.sx["& .MuiChartsGrid-line"].stroke).toBe("#2a3544");
    }
  });

  it("spaces the x-axis ticks by the chart width so phone labels never collide", () => {
    const shown = (width) =>
      Array.from({ length: 30 }, (_, index) => index).filter(
        (index) => xTickLabelInterval(30, width)(null, index)
      );

    // Wide charts keep the planned 5 ticks (0, 8, 16, 24, 29); unknown width (first paint / jsdom) too.
    expect(shown(0)).toEqual([0, 8, 16, 24, 29]);
    expect(shown(400)).toEqual([0, 8, 16, 24, 29]);
    expect(shown(520)).toEqual([0, 8, 16, 24, 29]);
    // Narrow charts (phones, 2-column charts at 1024 px) drop to 4 evenly spaced ticks:
    // 28 Nov, 8 Dec, 17 Dec, 27 Dec — "22 Dec" and "27 Dec" no longer touch.
    expect(shown(399)).toEqual([0, 10, 19, 29]);
    expect(shown(318)).toEqual([0, 10, 19, 29]);
    expect(shown(280)).toEqual([0, 10, 19, 29]);
    // Defensive: a one-point series only shows its single tick.
    expect([0].filter((index) => xTickLabelInterval(1, 300)(null, index))).toEqual([0]);
  });

  it("lists the latest reports and newest users with links to their admin pages", () => {
    mocks.useAdminStats.mockReturnValue(hookState(makeStats()));
    renderPage();

    const reports = panelOf("Latest reports");
    const firstReport = within(reports).getByRole("link", { name: /Produce listing #12/ });
    expect(firstReport.getAttribute("href")).toBe("/admin/reports/51");
    expect(firstReport.textContent).toContain("Scam or fraud");
    expect(firstReport.textContent).toContain("Pending AI");
    expect(firstReport.textContent).toContain(formatShortDate("2026-12-26T10:00:00+00:00"));
    const secondReport = within(reports).getByRole("link", { name: /Message #99/ });
    expect(secondReport.getAttribute("href")).toBe("/admin/reports/47");
    expect(secondReport.textContent).toContain("Harassment or abuse");
    expect(secondReport.textContent).toContain("AI failed");
    expect(within(reports).getByRole("link", { name: "All reports" }).getAttribute("href")).toBe(
      "/admin/reports"
    );

    const users = panelOf("Newest users");
    const firstUser = within(users).getByRole("link", { name: /Sadia Akter/ });
    expect(firstUser.getAttribute("href")).toBe("/admin/users/21");
    expect(firstUser.textContent).toContain("Khulna");
    expect(firstUser.textContent).toContain(`Joined ${formatShortDate("2026-12-26T09:00:00+00:00")}`);
    expect(firstUser.querySelector("img").getAttribute("src")).toBe("/images/user-avatar.png");
    const secondUser = within(users).getByRole("link", { name: /Tanvir Hasan/ });
    expect(secondUser.getAttribute("href")).toBe("/admin/users/22");
    expect(secondUser.querySelector("img").getAttribute("src")).toBe("https://example.test/tanvir.jpg");
    expect(within(users).getByRole("link", { name: "All users" }).getAttribute("href")).toBe("/admin/users");
  });

  it("shows zero and empty states: all clear, no charts, empty lists and zero tiles", () => {
    mocks.useAdminStats.mockReturnValue(hookState(makeZeroStats()));
    renderPage();

    const queue = panelOf("Queue health");
    expect(within(queue).getByTestId("queue-attention").textContent).toContain("All clear");
    expect(within(queue).queryByText("Need attention")).toBeNull();
    expect(within(queue).getByText("None")).toBeTruthy();

    // No flat empty charts: each of the four panels shows the no-activity message instead.
    expect(screen.queryAllByTestId("line-chart")).toHaveLength(0);
    expect(screen.getAllByText("No activity in the last 30 days.")).toHaveLength(4);
    expect(mocks.lineCharts).toHaveLength(0);

    expect(within(panelOf("Latest reports")).getByText("No reports yet.")).toBeTruthy();
    expect(within(panelOf("Newest users")).getByText("No users yet.")).toBeTruthy();

    const summary = panelOf("At a glance");
    expect(within(summary).getByText("0 new, 0 active in the last 30 days")).toBeTruthy();
    expect(within(summary).getAllByText("0").length).toBeGreaterThanOrEqual(4);
  });

  it("shows the API error message and retries through the hook", () => {
    const retry = vi.fn();
    mocks.useAdminStats.mockReturnValue({
      status: "error",
      data: null,
      error: { response: { status: 500, data: { error: "Couldn't reach the stats service." } } },
      retry,
    });
    renderPage();

    const alert = screen.getByRole("alert");
    for (const cls of ["rounded-2xl", "border", "border-gray-200", "bg-surface", "shadow-lg"]) {
      expect(alert.className).toContain(cls);
    }
    expect(alert.textContent).toContain("Couldn't reach the stats service.");
    expect(screen.queryByRole("heading", { level: 2, name: "Queue health" })).toBeNull();
    expect(screen.queryByTestId("line-chart")).toBeNull();

    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("falls back to the admin error copy when the error has no API message", () => {
    mocks.useAdminStats.mockReturnValue({
      status: "error",
      data: null,
      error: new Error("offline"),
      retry: vi.fn(),
    });
    renderPage();

    expect(screen.getByRole("alert").textContent).toContain(
      "Couldn't load the dashboard. Please try again."
    );
  });
});

function renderPageWithStats() {
  mocks.useAdminStats.mockReturnValue(hookState(makeStats()));
  return renderPage();
}
