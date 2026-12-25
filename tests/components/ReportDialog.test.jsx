import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import ReportDialog from "@/features/moderation/components/ReportDialog";
import { submitReport } from "@/features/moderation/api";
import { REPORT_DETAILS_MAX, REPORT_REASONS } from "@/constants/moderation";

vi.mock("@/features/moderation/api", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, submitReport: vi.fn() };
});

function ui(props = {}) {
  return (
    <LanguageProvider>
      <ReportDialog
        open
        reportableType="produce"
        reportableId={42}
        onClose={vi.fn()}
        {...props}
      />
    </LanguageProvider>
  );
}

function renderDialog(props = {}) {
  return render(ui(props));
}

describe("FE-5.1 ReportDialog", () => {
  beforeEach(() => {
    submitReport.mockReset();
  });

  it("shows the title for the reported target and every reason from the constants", () => {
    const { rerender } = renderDialog();

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Report listing")).toBeTruthy();
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(REPORT_REASONS.length);
    expect(radios.map((radio) => radio.value)).toEqual(REPORT_REASONS);
    expect(screen.getByRole("radio", { name: "Spam" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Scam or fraud" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Something else" })).toBeTruthy();
    expect(radios.every((radio) => !radio.checked)).toBe(true);

    rerender(ui({ reportableType: "message", reportableId: 8 }));
    expect(screen.getByText("Report message")).toBeTruthy();

    rerender(ui({ reportableType: "equipment", reportableId: 3 }));
    expect(screen.getByText("Report listing")).toBeTruthy();

    rerender(ui({ reportableType: "blog", reportableId: 11 }));
    expect(screen.getByText("Report post")).toBeTruthy();
  });

  it("asks for a reason instead of sending a report without one", async () => {
    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));

    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "Choose a reason to continue."
    );
    expect(submitReport).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("radio", { name: "Spam" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("radio", { name: "Spam" }).checked).toBe(true);
  });

  it("shows the privacy-note slot when given, and nothing when it is not", () => {
    const { unmount } = renderDialog({
      reportableType: "message",
      reportableId: 8,
      privacyNote: "The text of this message will be shared with our moderation team for review.",
    });
    expect(
      screen.getByText("The text of this message will be shared with our moderation team for review.")
    ).toBeTruthy();
    unmount();

    renderDialog();
    expect(screen.queryByText(/shared with our moderation team/i)).toBeNull();
  });

  it("submits a listing report with only type, id, reason and trimmed details, then shows the success state", async () => {
    submitReport.mockResolvedValue({ id: 21, status: "pending_ai" });
    const onClose = vi.fn();
    const onReported = vi.fn();
    renderDialog({
      reportableType: "produce",
      reportableId: 42,
      messageText: "must not be sent for listings",
      onClose,
      onReported,
    });

    fireEvent.click(screen.getByRole("radio", { name: "Fake or misleading" }));
    const details = screen.getByLabelText("More details (optional)");
    expect(details.getAttribute("maxlength")).toBe(String(REPORT_DETAILS_MAX));
    fireEvent.change(details, { target: { value: "  Wrong category shown  " } });
    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));

    expect(await screen.findByText("Thanks, we'll review it")).toBeTruthy();
    expect(submitReport).toHaveBeenCalledTimes(1);
    expect(submitReport).toHaveBeenCalledWith({
      reportable_type: "produce",
      reportable_id: 42,
      reason: "fake_misleading",
      details: "Wrong category shown",
    });
    expect(onReported).toHaveBeenCalledWith({ id: 21, status: "pending_ai" });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByText(/pending_ai|ai_reviewed|verdict|admin decision/i)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("omits empty details and never sends message_text for a listing", async () => {
    submitReport.mockResolvedValue({ id: 22, status: "pending_ai" });
    renderDialog({ reportableType: "blog", reportableId: 5, messageText: "ignored" });

    fireEvent.click(screen.getByRole("radio", { name: "Something else" }));
    fireEvent.change(screen.getByLabelText("More details (optional)"), {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));

    await screen.findByText("Thanks, we'll review it");
    expect(submitReport).toHaveBeenCalledWith({
      reportable_type: "blog",
      reportable_id: 5,
      reason: "other",
    });
  });

  it("sends the decrypted message_text for message reports, including an empty text for attachment-only messages", async () => {
    submitReport.mockResolvedValue({ id: 30, status: "pending_ai" });
    const { unmount } = renderDialog({
      reportableType: "message",
      reportableId: 8,
      messageText: "Meet me at the market at 6",
      privacyNote: "Message text is shared for review.",
    });

    fireEvent.click(screen.getByRole("radio", { name: "Harassment or abuse" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));
    await screen.findByText("Thanks, we'll review it");

    expect(submitReport).toHaveBeenCalledWith({
      reportable_type: "message",
      reportable_id: 8,
      reason: "harassment_abuse",
      message_text: "Meet me at the market at 6",
    });
    unmount();

    submitReport.mockClear();
    renderDialog({ reportableType: "message", reportableId: 9, messageText: "" });
    fireEvent.click(screen.getByRole("radio", { name: "Spam" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));
    await screen.findByText("Thanks, we'll review it");

    expect(submitReport).toHaveBeenCalledWith({
      reportable_type: "message",
      reportable_id: 9,
      reason: "spam",
      message_text: "",
    });
  });

  it("closes when clicking outside the dialog", async () => {
    const onClose = vi.fn();
    renderDialog({ onClose });

    // Radix attaches its outside-pointer listener on the next tick.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    fireEvent.pointerDown(document.body);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows a loading state while submitting and blocks closing until the request finishes", async () => {
    let resolveRequest;
    submitReport.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      })
    );
    const onClose = vi.fn();
    renderDialog({ onClose });

    fireEvent.click(screen.getByRole("radio", { name: "Spam" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));

    const busy = screen.getByRole("button", { name: "Submitting…" });
    expect(busy.disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Cancel" }).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    fireEvent.pointerDown(document.body);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Submitting…" }).disabled).toBe(true);

    await act(async () => {
      resolveRequest({ id: 40, status: "pending_ai" });
    });
    expect(screen.getByText("Thanks, we'll review it")).toBeTruthy();
  });

  it("keeps the form and shows the API error when submitting fails", async () => {
    submitReport.mockRejectedValue({
      response: { status: 422, data: { error: "You can't report your own content." } },
    });
    renderDialog();

    fireEvent.click(screen.getByRole("radio", { name: "Scam or fraud" }));
    fireEvent.change(screen.getByLabelText("More details (optional)"), {
      target: { value: "Suspicious buyer" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));

    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "You can't report your own content."
    );
    expect(screen.getByRole("radio", { name: "Scam or fraud" }).checked).toBe(true);
    expect(screen.getByLabelText("More details (optional)").value).toBe("Suspicious buyer");
    expect(screen.getByRole("button", { name: "Submit report" }).disabled).toBe(false);
    expect(screen.queryByText("Thanks, we'll review it")).toBeNull();
  });

  it("handles 409 ALREADY_REPORTED as an already-reported outcome, not a generic failure", async () => {
    submitReport.mockRejectedValue({
      response: {
        status: 409,
        data: { error: "You have already reported this. It is still being reviewed.", code: "ALREADY_REPORTED" },
      },
    });
    const onReported = vi.fn();
    renderDialog({ onReported });

    fireEvent.click(screen.getByRole("radio", { name: "Spam" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));

    expect(await screen.findByText("You've already reported this")).toBeTruthy();
    expect(screen.getByText("Our moderation team is still reviewing it.")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(onReported).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Done" })).toBeTruthy();
  });

  it("resets the form and result state when reopened", async () => {
    submitReport.mockResolvedValue({ id: 50, status: "pending_ai" });
    const { rerender } = renderDialog();

    fireEvent.click(screen.getByRole("radio", { name: "Spam" }));
    fireEvent.change(screen.getByLabelText("More details (optional)"), {
      target: { value: "Old details" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));
    await screen.findByText("Thanks, we'll review it");

    rerender(ui({ open: false }));
    rerender(ui({ open: true }));

    expect(screen.getByRole("radio", { name: "Spam" }).checked).toBe(false);
    expect(screen.getByLabelText("More details (optional)").value).toBe("");
    expect(screen.queryByText("Thanks, we'll review it")).toBeNull();
    expect(screen.getByRole("button", { name: "Submit report" })).toBeTruthy();
  });
});
