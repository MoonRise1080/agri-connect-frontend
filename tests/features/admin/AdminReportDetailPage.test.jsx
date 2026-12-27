import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import { formatDateTime, formatShortDate } from "@/lib/format";
import AdminReportDetailPage from "@/features/admin/pages/AdminReportDetailPage";

const mocks = vi.hoisted(() => ({
  getAdminReport: vi.fn(),
  decideAdminReport: vi.fn(),
  recheckAdminReport: vi.fn(),
}));

vi.mock("@/features/admin/api", () => ({
  getAdminReport: mocks.getAdminReport,
  decideAdminReport: mocks.decideAdminReport,
  recheckAdminReport: mocks.recheckAdminReport,
}));

const REPORTER = {
  id: 3,
  name: "Karim Ahmed",
  avatar_url: null,
  district: "Dhaka",
  member_since: "2026-01-15",
};
const REPORTED_USER = {
  id: 7,
  name: "Rashed Mia",
  avatar_url: "https://example.test/rashed.jpg",
  district: "Tangail",
  member_since: "2026-02-20",
};
const ADMIN = {
  id: 4,
  name: "Nusrat Jahan",
  avatar_url: "https://example.test/nusrat.jpg",
  district: "Dhaka",
  member_since: "2026-01-01",
};

const PRODUCE_SNAPSHOT = {
  listing_kind: "produce",
  title: "Fresh Rice",
  description: "Organic rice from Tangail.",
  category: "grains",
  price: "120.00",
  unit: "kg",
  available_units_left: 50,
  location: "Tangail",
  harvest_date: "2026-12-01",
  image_urls: ["https://example.test/rice-1.jpg", "https://example.test/rice-2.jpg"],
};

const AI_REPORT = {
  verdict: "violation",
  categories: ["scam_fraud", "spam"],
  severity: "high",
  confidence: 0.92,
  summary: "The listing asks for advance payment outside the platform.",
  recommendation: "remove_content",
  evidence: ['"Send 1000 taka first"', "Price far below market"],
};

// Backend GET /api/admin/reports/{id} detail (AdminReportResource, BE-5.6).
function makeDetail(overrides = {}) {
  return {
    id: 51,
    reporter_id: 3,
    reportable_type: "produce",
    reportable_id: 12,
    reported_user_id: 7,
    reason: "scam_fraud",
    details: "Asking for money before delivery.",
    status: "ai_reviewed",
    created_at: "2026-12-26T10:00:00+00:00",
    updated_at: "2026-12-26T10:05:00+00:00",
    ai_model: "gemini-3.5-flash-lite",
    ai_checked_at: "2026-12-26T10:02:00+00:00",
    decision: null,
    decision_note: null,
    decided_at: null,
    snapshot: PRODUCE_SNAPSHOT,
    ai_report: AI_REPORT,
    reporter: REPORTER,
    reported_user: REPORTED_USER,
    decided_by: null,
    related_count: 2,
    ...overrides,
  };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function apiError(status, message, code) {
  return {
    response: {
      status,
      data: { error: message, message, ...(code ? { code } : {}) },
    },
  };
}

const PENDING_AI_COPY =
  "The AI check is pending. Its advisory report will appear here once the check finishes — refresh the page to see it.";
const FAILED_AI_COPY =
  "The AI check failed, so there is no AI report. Recheck, or decide from the snapshot and report details.";
const NO_AI_COPY = "No AI report is stored for this report.";
const ADVISORY_COPY = "Advisory only: the AI never closes a report. An admin always decides.";

const EFFECTS = {
  no_action: "Closes the report without changing the content or the reported user's account.",
  remove_content:
    "Permanently removes the reported content — a listing or blog post is deleted, or a message is wiped for everyone in the chat. The report snapshot is kept.",
  warn_user:
    "Emails a warning to the reported user. Their content stays up and their account stays active.",
  suspend_user:
    "Suspends the reported user's account: they are logged out at once and can't log in again. All other open reports about them are also resolved with Suspend user. Their listings stay visible but can't be contacted.",
};

function renderPage(entry = "/admin/reports/51") {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/admin/reports" element={<div data-testid="reports-queue">Queue</div>} />
          <Route path="/admin/reports/:id" element={<AdminReportDetailPage />} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

async function renderLoaded(detail, entry = "/admin/reports/51") {
  mocks.getAdminReport.mockResolvedValue(detail);
  const view = renderPage(entry);
  await screen.findByRole("heading", { level: 2, name: "Snapshot" });
  return view;
}

const panelByHeading = (name) =>
  screen.getByRole("heading", { level: 2, name }).closest("section");
const flat = (element) => element.textContent.replace(/\s+/g, " ").trim();

// FE-9.4.2 / UI18: /admin/reports/:id — full report, AI advisory card, decision form with
// confirm step, recheck for ai_failed/ai_reviewed and the read-only resolved state.
describe("FE-9.4 AdminReportDetailPage", () => {
  beforeEach(() => {
    mocks.getAdminReport.mockReset();
    mocks.decideAdminReport.mockReset();
    mocks.recheckAdminReport.mockReset();
  });

  it("shows the back link, the Report #{id} heading and a loading skeleton while the detail loads", async () => {
    const pending = deferred();
    mocks.getAdminReport.mockReturnValue(pending.promise);
    renderPage();

    expect(mocks.getAdminReport).toHaveBeenCalledWith("51");
    const heading = screen.getByRole("heading", { level: 1, name: "Report #51" });
    expect(heading.className).toContain("font-display");
    const back = screen.getByRole("link", { name: "Back to reports" });
    expect(back.getAttribute("href")).toBe("/admin/reports");
    expect(screen.queryByText(/reported for/)).toBeNull();

    const loading = screen.getByRole("status");
    expect(loading.getAttribute("aria-busy")).toBe("true");
    expect(loading.textContent).toContain("Loading the report");
    expect(loading.querySelector(".animate-pulse")).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 2, name: "Snapshot" })).toBeNull();

    await act(async () => {
      pending.resolve(makeDetail());
    });
    expect(await screen.findByRole("heading", { level: 2, name: "Snapshot" })).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText("Produce listing #12 reported for Scam or fraud.")).toBeTruthy();
  });

  it("shows the load error with Try again and refreshes, falling back to the generic copy", async () => {
    mocks.getAdminReport
      .mockRejectedValueOnce(apiError(404, "Report not found."))
      .mockResolvedValueOnce(makeDetail());
    const first = renderPage();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Report not found.");
    for (const cls of ["rounded-2xl", "border", "border-gray-200", "bg-surface", "shadow-lg"]) {
      expect(alert.className).toContain(cls);
    }
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { level: 2, name: "Snapshot" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(2);
    first.unmount();

    mocks.getAdminReport.mockRejectedValueOnce(new Error("offline"));
    renderPage();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Couldn't load this report. Please try again."
    );
  });

  it("navigates back to the report queue from the back link", async () => {
    await renderLoaded(makeDetail());
    fireEvent.click(screen.getByRole("link", { name: "Back to reports" }));
    expect(await screen.findByTestId("reports-queue")).toBeTruthy();
  });

  it("shows the report facts, the reporter and reported user cards and the related count", async () => {
    await renderLoaded(makeDetail());

    expect(screen.getByText("Produce listing #12 reported for Scam or fraud.")).toBeTruthy();
    expect(screen.getByText("AI reviewed")).toBeTruthy();

    const facts = panelByHeading("Report details");
    expect(within(facts).getByText("#51")).toBeTruthy();
    expect(within(facts).getByText("Scam or fraud")).toBeTruthy();
    expect(within(facts).getByText("Asking for money before delivery.")).toBeTruthy();
    expect(within(facts).getByText("Related reports")).toBeTruthy();
    expect(within(facts).getByText("2")).toBeTruthy();
    expect(facts.textContent).toContain(formatDateTime("2026-12-26T10:00:00+00:00"));

    const reporter = panelByHeading("Reporter");
    expect(within(reporter).getByText("Karim Ahmed")).toBeTruthy();
    expect(within(reporter).getByText("#3")).toBeTruthy();
    expect(within(reporter).getByText("Dhaka")).toBeTruthy();
    expect(
      within(reporter).getByText(`Member since ${formatShortDate("2026-01-15")}`)
    ).toBeTruthy();
    expect(reporter.querySelector("img").getAttribute("src")).toBe("/images/user-avatar.png");

    const reported = panelByHeading("Reported user");
    expect(within(reported).getByText("Rashed Mia")).toBeTruthy();
    expect(within(reported).getByText("#7")).toBeTruthy();
    expect(within(reported).getByText("Tangail")).toBeTruthy();
    expect(
      within(reported).getByText(`Member since ${formatShortDate("2026-02-20")}`)
    ).toBeTruthy();
    expect(reported.querySelector("img").getAttribute("src")).toBe(
      "https://example.test/rashed.jpg"
    );
  });

  it("renders a produce snapshot's fields, thumbnails and links", async () => {
    await renderLoaded(makeDetail());
    const snapshot = panelByHeading("Snapshot");

    expect(
      within(snapshot).getByText("The reported content as it was when the report was made.")
    ).toBeTruthy();
    expect(within(snapshot).getByRole("heading", { level: 3, name: "Fresh Rice" })).toBeTruthy();
    expect(within(snapshot).getByText("Organic rice from Tangail.")).toBeTruthy();

    const text = flat(snapshot);
    for (const part of [
      "Category",
      "Grains",
      "Price",
      "Tk 120",
      "Unit",
      "kg",
      "Available units left",
      "50",
      "Location",
      "Tangail",
      "Harvest date",
    ]) {
      expect(text).toContain(part);
    }
    expect(within(snapshot).getByText(formatShortDate("2026-12-01"))).toBeTruthy();

    const images = snapshot.querySelectorAll("img");
    expect(images).toHaveLength(2);
    expect(images[0].getAttribute("src")).toBe("https://example.test/rice-1.jpg");
    expect(images[1].getAttribute("src")).toBe("https://example.test/rice-2.jpg");

    const links = within(snapshot).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "https://example.test/rice-1.jpg",
      "https://example.test/rice-2.jpg",
    ]);
    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    }
    expect(within(snapshot).getByRole("link", { name: "Open image 1 in a new tab" })).toBeTruthy();
    expect(within(snapshot).getByRole("link", { name: "Open image 2 in a new tab" })).toBeTruthy();
  });

  it("renders snapshot and report text as text, never as HTML", async () => {
    const hostile =
      '<img src=x onerror="window.pwned=1"><b>Bold claim</b><script>window.pwned=2</script>';
    await renderLoaded(
      makeDetail({
        details: "<u>Report details</u>",
        snapshot: {
          ...PRODUCE_SNAPSHOT,
          title: "<i>Title</i>",
          description: hostile,
          location: "<svg onload=window.pwned=3>",
        },
      })
    );

    const snapshot = panelByHeading("Snapshot");
    expect(within(snapshot).getByText(hostile)).toBeTruthy();
    expect(within(snapshot).getByText("<i>Title</i>")).toBeTruthy();
    expect(within(snapshot).getByText("<svg onload=window.pwned=3>")).toBeTruthy();
    expect(within(panelByHeading("Report details")).getByText("<u>Report details</u>")).toBeTruthy();

    expect(snapshot.querySelector("b")).toBeNull();
    expect(snapshot.querySelector("script")).toBeNull();
    expect(snapshot.querySelector('img[src="x"]')).toBeNull();
    expect(snapshot.querySelector("svg[onload]")).toBeNull();
    expect(panelByHeading("Report details").querySelector("u")).toBeNull();
    expect(window.pwned).toBeUndefined();
  });

  it("renders equipment and blog snapshots with their own fields and image", async () => {
    const equipment = await renderLoaded(
      makeDetail({
        reportable_type: "equipment",
        reportable_id: 204,
        reason: "fake_misleading",
        snapshot: {
          listing_kind: "equipment",
          title: "Power Tiller",
          description: "Runs well.",
          category: "tillage",
          equipment_type: "for sale",
          condition: "used",
          price: "18500.00",
          location: "Bogura",
          manufacturing_date: "2024-03-10",
          image_urls: ["https://example.test/tiller.jpg"],
        },
      })
    );

    let snapshot = panelByHeading("Snapshot");
    let text = flat(snapshot);
    for (const part of [
      "Power Tiller",
      "Runs well.",
      "Category",
      "Tillage",
      "Type",
      "For Sale",
      "Condition",
      "Used",
      "Tk 18,500",
      "Bogura",
    ]) {
      expect(text, part).toContain(part);
    }
    expect(within(snapshot).getByText(formatShortDate("2024-03-10"))).toBeTruthy();
    expect(snapshot.querySelectorAll("img")).toHaveLength(1);
    expect(snapshot.querySelector("img").getAttribute("src")).toBe(
      "https://example.test/tiller.jpg"
    );
    equipment.unmount();

    await renderLoaded(
      makeDetail({
        reportable_type: "blog",
        reportable_id: 31,
        reason: "inappropriate_content",
        snapshot: {
          title: "Rice prices this week",
          description: "A market update.",
          category: "Market Update",
          image_url: "https://example.test/blog.jpg",
          blogger_name: "Sadia Akter",
        },
      })
    );

    snapshot = panelByHeading("Snapshot");
    text = flat(snapshot);
    for (const part of [
      "Rice prices this week",
      "A market update.",
      "Market Update",
      "Blogger",
      "Sadia Akter",
    ]) {
      expect(text, part).toContain(part);
    }
    expect(snapshot.querySelector("img").getAttribute("src")).toBe(
      "https://example.test/blog.jpg"
    );
  });

  it("renders a message snapshot as text with metadata and the attachment-only note", async () => {
    const first = await renderLoaded(
      makeDetail({
        reportable_type: "message",
        reportable_id: 99,
        reason: "harassment_abuse",
        snapshot: {
          conversation_id: 41,
          message_id: 99,
          sender_id: 7,
          message_type: "text",
          message_text: "Send me 1000 taka first.\nThen I deliver.",
          attachment_count: 0,
        },
      })
    );

    let snapshot = panelByHeading("Snapshot");
    const quote = snapshot.querySelector("blockquote");
    expect(quote.textContent).toBe("Send me 1000 taka first.\nThen I deliver.");
    expect(quote.className).toContain("whitespace-pre-wrap");
    let text = flat(snapshot);
    for (const part of [
      "Message text",
      "Message",
      "#99",
      "Conversation",
      "#41",
      "Sender",
      "#7",
      "Message type",
      "Text",
      "Attachments",
      "0",
    ]) {
      expect(text, part).toContain(part);
    }
    first.unmount();

    await renderLoaded(
      makeDetail({
        reportable_type: "message",
        reportable_id: 100,
        snapshot: {
          conversation_id: 41,
          message_id: 100,
          sender_id: 7,
          message_type: "attachment",
          message_text: "",
          attachment_count: 2,
        },
      })
    );
    snapshot = panelByHeading("Snapshot");
    expect(
      within(snapshot).getByText("This message had no text (attachment-only).")
    ).toBeTruthy();
    expect(snapshot.querySelector("blockquote")).toBeNull();
    expect(flat(snapshot)).toContain("Attachments");
    expect(within(snapshot).getByText("2")).toBeTruthy();
  });

  it("shows snapshot empty states and unavailable-account notes when data is missing", async () => {
    const missing = await renderLoaded(makeDetail({ snapshot: null }));
    expect(
      within(panelByHeading("Snapshot")).getByText("No snapshot is stored for this report.")
    ).toBeTruthy();
    missing.unmount();

    const unknown = await renderLoaded(
      makeDetail({ reportable_type: "mystery", snapshot: { title: "?" } })
    );
    expect(
      within(panelByHeading("Snapshot")).getByText("This snapshot can't be displayed.")
    ).toBeTruthy();
    unknown.unmount();

    await renderLoaded(makeDetail({ reporter: null, reported_user: null }));
    expect(
      within(panelByHeading("Reporter")).getByText("This account is unavailable.")
    ).toBeTruthy();
    expect(
      within(panelByHeading("Reported user")).getByText("This account is unavailable.")
    ).toBeTruthy();
  });

  it("shows the AI review card clearly marked advisory with every AI field and the recheck button", async () => {
    await renderLoaded(makeDetail());
    const ai = panelByHeading("AI review");

    expect(within(ai).getByText(ADVISORY_COPY)).toBeTruthy();
    expect(within(ai).getByText("Verdict")).toBeTruthy();
    expect(within(ai).getByText("Violation")).toBeTruthy();
    expect(within(ai).getByText("Severity")).toBeTruthy();
    expect(within(ai).getByText("High")).toBeTruthy();
    expect(within(ai).getByText("Confidence")).toBeTruthy();
    expect(within(ai).getByText("92%")).toBeTruthy();
    expect(within(ai).getByText("Categories")).toBeTruthy();
    expect(within(ai).getByText("Scam or fraud")).toBeTruthy();
    expect(within(ai).getByText("Spam")).toBeTruthy();
    expect(within(ai).getByText("Summary")).toBeTruthy();
    expect(
      within(ai).getByText("The listing asks for advance payment outside the platform.")
    ).toBeTruthy();
    expect(within(ai).getByText("AI recommendation")).toBeTruthy();
    expect(within(ai).getByText("Remove content")).toBeTruthy();
    expect(within(ai).getByText("Evidence")).toBeTruthy();
    expect(within(ai).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      '"Send 1000 taka first"',
      "Price far below market",
    ]);
    expect(within(ai).getByText("Model")).toBeTruthy();
    expect(within(ai).getByText("gemini-3.5-flash-lite")).toBeTruthy();
    expect(within(ai).getByText("Checked")).toBeTruthy();
    expect(ai.textContent).toContain(formatDateTime("2026-12-26T10:02:00+00:00"));
    expect(within(ai).getByRole("button", { name: "Recheck with AI" })).toBeTruthy();
  });

  it("shows recheck only for ai_failed/ai_reviewed and explains pending, failed and missing AI reports", async () => {
    const cases = [
      {
        overrides: { status: "pending_ai", ai_report: null, ai_model: null, ai_checked_at: null },
        copy: PENDING_AI_COPY,
        recheck: false,
      },
      {
        overrides: { status: "ai_failed", ai_report: null, ai_model: null, ai_checked_at: null },
        copy: FAILED_AI_COPY,
        recheck: true,
      },
      {
        overrides: { status: "ai_reviewed", ai_report: null, ai_model: null, ai_checked_at: null },
        copy: NO_AI_COPY,
        recheck: true,
      },
    ];

    for (const { overrides, copy, recheck } of cases) {
      const view = await renderLoaded(makeDetail(overrides));
      const ai = panelByHeading("AI review");
      expect(within(ai).getByText(ADVISORY_COPY), overrides.status).toBeTruthy();
      expect(within(ai).getByText(copy), overrides.status).toBeTruthy();
      expect(
        Boolean(within(ai).queryByRole("button", { name: "Recheck with AI" })),
        overrides.status
      ).toBe(recheck);
      view.unmount();
    }

    await renderLoaded(
      makeDetail({
        status: "resolved",
        decision: "no_action",
        decided_by: ADMIN,
        decided_at: "2026-12-27T08:00:00+00:00",
        ai_report: null,
        ai_model: null,
        ai_checked_at: null,
      })
    );
    expect(within(panelByHeading("AI review")).getByText(NO_AI_COPY)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Recheck with AI" })).toBeNull();
  });

  it("renders the decision form with four choices, each effect warning, the note counter and validation", async () => {
    const first = await renderLoaded(makeDetail({ status: "ai_failed", ai_report: null }));
    let panel = panelByHeading("Decision");

    const radios = within(panel).getAllByRole("radio");
    expect(radios.map((radio) => radio.getAttribute("aria-label"))).toEqual([
      "No action",
      "Remove content",
      "Warn user",
      "Suspend user",
    ]);
    const text = flat(panel);
    for (const effect of Object.values(EFFECTS)) {
      expect(text).toContain(effect);
    }

    const submit = within(panel).getByRole("button", { name: "Review decision" });
    expect(submit.disabled).toBe(true);
    fireEvent.click(within(panel).getByRole("radio", { name: "Remove content" }));
    expect(within(panel).getByRole("radio", { name: "Remove content" }).checked).toBe(true);
    expect(submit.disabled).toBe(false);

    const note = within(panel).getByLabelText("Note (optional)");
    expect(note.getAttribute("maxlength")).toBe("1000");
    expect(within(panel).getByText("0/1000")).toBeTruthy();
    fireEvent.change(note, { target: { value: "Short note" } });
    expect(within(panel).getByText("10/1000")).toBeTruthy();

    fireEvent.change(note, { target: { value: "x".repeat(1001) } });
    fireEvent.click(submit);
    expect(within(panel).getByRole("alert").textContent).toBe(
      "Keep the note to 1,000 characters or fewer."
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(mocks.decideAdminReport).not.toHaveBeenCalled();
    first.unmount();

    await renderLoaded(makeDetail({ status: "pending_ai", ai_report: null }));
    panel = panelByHeading("Decision");
    expect(flat(panel)).toContain(
      "The AI check is still pending. You can decide now; a later AI result is ignored."
    );
  });

  it("asks for confirmation, cancels without sending, then sends the trimmed note and applies the returned detail", async () => {
    const initial = makeDetail();
    const updated = makeDetail({
      status: "resolved",
      decision: "warn_user",
      decision_note: "First warning: keep listings accurate.",
      decided_by: ADMIN,
      decided_at: "2026-12-27T08:15:00+00:00",
    });
    mocks.decideAdminReport.mockResolvedValue(updated);
    await renderLoaded(initial);

    const panel = panelByHeading("Decision");
    fireEvent.click(within(panel).getByRole("radio", { name: "Warn user" }));
    fireEvent.change(within(panel).getByLabelText("Note (optional)"), {
      target: { value: "  First warning: keep listings accurate.  " },
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Review decision" }));

    let dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByRole("heading", { name: "Confirm decision" })).toBeTruthy();
    expect(
      within(dialog).getByText("You are about to record this decision for Report #51.")
    ).toBeTruthy();
    expect(within(dialog).getByText("Warn user")).toBeTruthy();
    expect(within(dialog).getByText(EFFECTS.warn_user)).toBeTruthy();
    expect(
      within(dialog).getByText("First warning: keep listings accurate.")
    ).toBeTruthy();
    expect(
      within(dialog).getByText(
        "This marks the report as resolved and records your name and the time. It can't be undone."
      )
    ).toBeTruthy();
    expect(mocks.decideAdminReport).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(mocks.decideAdminReport).not.toHaveBeenCalled();

    fireEvent.click(within(panel).getByRole("button", { name: "Review decision" }));
    dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirm decision" }));

    await waitFor(() =>
      expect(mocks.decideAdminReport).toHaveBeenCalledWith(51, {
        decision: "warn_user",
        note: "First warning: keep listings accurate.",
      })
    );
    expect(mocks.decideAdminReport).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    // The response detail replaces the report: the form is replaced by the resolved card.
    const card = (
      await screen.findByRole("heading", { level: 2, name: "Decision recorded" })
    ).closest("section");
    expect(within(card).getByText("Warn user")).toBeTruthy();
    expect(within(card).getByText("First warning: keep listings accurate.")).toBeTruthy();
    expect(within(card).getByText("Nusrat Jahan")).toBeTruthy();
    expect(card.textContent).toContain(formatDateTime("2026-12-27T08:15:00+00:00"));
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Decision recorded.");
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(1);
  });

  it("omits the note field from the decision payload when the note is only whitespace", async () => {
    const updated = makeDetail({
      status: "resolved",
      decision: "no_action",
      decided_by: ADMIN,
      decided_at: "2026-12-27T09:00:00+00:00",
    });
    mocks.decideAdminReport.mockResolvedValue(updated);
    await renderLoaded(makeDetail());

    const panel = panelByHeading("Decision");
    fireEvent.click(within(panel).getByRole("radio", { name: "No action" }));
    fireEvent.change(within(panel).getByLabelText("Note (optional)"), {
      target: { value: "   " },
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Review decision" }));

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).queryByText("Note")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirm decision" }));

    await waitFor(() =>
      expect(mocks.decideAdminReport).toHaveBeenCalledWith(51, { decision: "no_action" })
    );
    const payload = mocks.decideAdminReport.mock.calls[0][1];
    expect(Object.hasOwn(payload, "note")).toBe(false);
  });

  it("shows a resolved report read-only with decision, note, deciding admin and time, hiding the form and recheck", async () => {
    await renderLoaded(
      makeDetail({
        status: "resolved",
        decision: "remove_content",
        decision_note: "Listing removed.\nSeller had prior warnings.",
        decided_by: ADMIN,
        decided_at: "2026-12-27T08:15:00+00:00",
      })
    );

    const card = panelByHeading("Decision recorded");
    expect(
      within(card).getByText("This report is resolved. The decision below is final.")
    ).toBeTruthy();
    expect(within(card).getByText("Remove content")).toBeTruthy();
    expect(
      within(card).getByText("Listing removed. Seller had prior warnings.")
    ).toBeTruthy();
    expect(within(card).getByText("Nusrat Jahan")).toBeTruthy();
    expect(within(card).getByText("#4")).toBeTruthy();
    expect(card.textContent).toContain(formatDateTime("2026-12-27T08:15:00+00:00"));
    expect(card.querySelector("img").getAttribute("src")).toBe(
      "https://example.test/nusrat.jpg"
    );

    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByLabelText("Note (optional)")).toBeNull();
    expect(screen.queryByRole("button", { name: "Review decision" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Recheck with AI" })).toBeNull();
  });

  it("shows fallbacks on a resolved report when the note or the deciding admin is missing", async () => {
    await renderLoaded(
      makeDetail({
        status: "resolved",
        decision: "no_action",
        decision_note: null,
        decided_by: null,
        decided_at: "2026-12-27T08:15:00+00:00",
        ai_report: null,
        ai_model: null,
        ai_checked_at: null,
      })
    );

    const card = panelByHeading("Decision recorded");
    expect(within(card).getByText("No note was added.")).toBeTruthy();
    expect(within(card).getByText("Decided by")).toBeTruthy();
    expect(within(card).queryByText("Nusrat Jahan")).toBeNull();
    expect(within(card).getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });

  it("rechecks an ai_failed report with a busy state, puts the returned pending_ai detail in place and announces it", async () => {
    const failed = makeDetail({
      status: "ai_failed",
      ai_report: null,
      ai_model: null,
      ai_checked_at: null,
    });
    const pending = makeDetail({
      status: "pending_ai",
      ai_report: null,
      ai_model: null,
      ai_checked_at: null,
    });
    const recheck = deferred();
    mocks.recheckAdminReport.mockReturnValue(recheck.promise);
    await renderLoaded(failed);

    fireEvent.click(within(panelByHeading("AI review")).getByRole("button", { name: "Recheck with AI" }));

    await waitFor(() => expect(mocks.recheckAdminReport).toHaveBeenCalledWith(51));
    expect(mocks.recheckAdminReport).toHaveBeenCalledTimes(1);
    const busy = within(panelByHeading("AI review")).getByRole("button", {
      name: "Rechecking…",
    });
    expect(busy.disabled).toBe(true);
    expect(busy.querySelector(".animate-spin")).toBeTruthy();

    await act(async () => {
      recheck.resolve(pending);
    });

    expect(await screen.findByRole("status")).toHaveProperty(
      "textContent",
      "AI recheck started."
    );
    const ai = panelByHeading("AI review");
    expect(within(ai).getByText(PENDING_AI_COPY)).toBeTruthy();
    expect(within(ai).queryByRole("button", { name: "Recheck with AI" })).toBeNull();
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(1);
  });

  it("handles REPORT_PENDING and REPORT_RESOLVED rechecks with the API message and refreshes the detail", async () => {
    const failed = makeDetail({
      status: "ai_failed",
      ai_report: null,
      ai_model: null,
      ai_checked_at: null,
    });
    const pending = makeDetail({
      status: "pending_ai",
      ai_report: null,
      ai_model: null,
      ai_checked_at: null,
    });

    mocks.getAdminReport.mockResolvedValueOnce(failed).mockResolvedValueOnce(pending);
    mocks.recheckAdminReport.mockRejectedValueOnce(
      apiError(409, "The AI check is already pending.", "REPORT_PENDING")
    );
    const first = renderPage();
    await screen.findByRole("heading", { level: 2, name: "Snapshot" });

    fireEvent.click(within(panelByHeading("AI review")).getByRole("button", { name: "Recheck with AI" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "The AI check is already pending."
    );
    await waitFor(() => expect(mocks.getAdminReport).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(PENDING_AI_COPY)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Recheck with AI" })).toBeNull();
    first.unmount();

    const resolved = makeDetail({
      status: "resolved",
      decision: "suspend_user",
      decision_note: "Suspended by another admin.",
      decided_by: ADMIN,
      decided_at: "2026-12-27T09:30:00+00:00",
    });
    mocks.getAdminReport.mockReset();
    mocks.recheckAdminReport.mockReset();
    mocks.getAdminReport.mockResolvedValueOnce(failed).mockResolvedValueOnce(resolved);
    mocks.recheckAdminReport.mockRejectedValueOnce(
      apiError(409, "A resolved report can't be checked again.", "REPORT_RESOLVED")
    );
    const second = renderPage();
    await screen.findByRole("heading", { level: 2, name: "Snapshot" });

    fireEvent.click(within(panelByHeading("AI review")).getByRole("button", { name: "Recheck with AI" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "A resolved report can't be checked again."
    );
    const card = (
      await screen.findByRole("heading", { level: 2, name: "Decision recorded" })
    ).closest("section");
    expect(within(card).getByText("Suspend user")).toBeTruthy();
    expect(within(card).getByText("Suspended by another admin.")).toBeTruthy();
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("button", { name: "Recheck with AI" })).toBeNull();
    second.unmount();
  });

  it("shows other recheck errors without refreshing the detail and re-enables the button", async () => {
    const failed = makeDetail({
      status: "ai_failed",
      ai_report: null,
      ai_model: null,
      ai_checked_at: null,
    });
    const first = await renderLoaded(failed);
    mocks.recheckAdminReport.mockRejectedValueOnce(apiError(500, "AI service is unavailable."));

    fireEvent.click(within(panelByHeading("AI review")).getByRole("button", { name: "Recheck with AI" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "AI service is unavailable."
    );
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(1);
    const button = within(panelByHeading("AI review")).getByRole("button", {
      name: "Recheck with AI",
    });
    expect(button.disabled).toBe(false);
    first.unmount();

    await renderLoaded(failed);
    mocks.recheckAdminReport.mockRejectedValueOnce(new Error("offline"));
    fireEvent.click(within(panelByHeading("AI review")).getByRole("button", { name: "Recheck with AI" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Couldn't start the AI recheck. Please try again."
    );
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(2);
  });

  it("keeps the confirm dialog open with the error when saving fails and lets the admin confirm again", async () => {
    const updated = makeDetail({
      status: "resolved",
      decision: "suspend_user",
      decided_by: ADMIN,
      decided_at: "2026-12-27T08:15:00+00:00",
    });
    mocks.decideAdminReport
      .mockRejectedValueOnce(apiError(500, "Couldn't save the decision right now."))
      .mockResolvedValueOnce(updated);
    await renderLoaded(makeDetail());

    const panel = panelByHeading("Decision");
    fireEvent.click(within(panel).getByRole("radio", { name: "Suspend user" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Review decision" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirm decision" }));

    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      "Couldn't save the decision right now."
    );
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(1);

    const confirmAgain = within(dialog).getByRole("button", { name: "Confirm decision" });
    expect(confirmAgain.disabled).toBe(false);
    fireEvent.click(confirmAgain);

    await waitFor(() => expect(mocks.decideAdminReport).toHaveBeenCalledTimes(2));
    expect(mocks.decideAdminReport).toHaveBeenNthCalledWith(1, 51, {
      decision: "suspend_user",
    });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    const card = (
      await screen.findByRole("heading", { level: 2, name: "Decision recorded" })
    ).closest("section");
    expect(within(card).getByText("Suspend user")).toBeTruthy();
  });

  it("handles REPORT_RESOLVED on a decision by closing the dialog, showing the API message and refreshing the detail", async () => {
    const initial = makeDetail();
    const resolved = makeDetail({
      status: "resolved",
      decision: "no_action",
      decision_note: "Closed by another admin.",
      decided_by: ADMIN,
      decided_at: "2026-12-27T09:00:00+00:00",
    });
    mocks.getAdminReport.mockResolvedValueOnce(initial).mockResolvedValueOnce(resolved);
    mocks.decideAdminReport.mockRejectedValueOnce(
      apiError(409, "This report is already resolved.", "REPORT_RESOLVED")
    );
    renderPage();
    await screen.findByRole("heading", { level: 2, name: "Snapshot" });

    const panel = panelByHeading("Decision");
    fireEvent.click(within(panel).getByRole("radio", { name: "No action" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Review decision" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirm decision" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect((await screen.findByRole("alert")).textContent).toContain(
      "This report is already resolved."
    );
    const card = (
      await screen.findByRole("heading", { level: 2, name: "Decision recorded" })
    ).closest("section");
    expect(within(card).getByText("No action")).toBeTruthy();
    expect(within(card).getByText("Closed by another admin.")).toBeTruthy();
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("radio")).toBeNull();
  });
});
