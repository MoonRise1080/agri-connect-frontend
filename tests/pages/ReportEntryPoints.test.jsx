import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import ProduceDetailsPage from "@/features/produce/pages/ProduceDetailsPage";
import EquipmentDetailsPage from "@/features/equipment/pages/EquipmentDetailsPage";
import BlogDetailsPage from "@/features/blog/pages/BlogDetailsPage";
import { submitReport } from "@/features/moderation/api";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  openAuthPrompt: vi.fn(),
  getProduce: vi.fn(),
  getSimilarProduce: vi.fn(),
  deleteProduce: vi.fn(),
  getEquipmentItem: vi.fn(),
  getSimilarEquipment: vi.fn(),
  deleteEquipment: vi.fn(),
  getBlog: vi.fn(),
  deleteBlog: vi.fn(),
}));

vi.mock("@/context/authContext", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/features/auth/authPromptContext", () => ({
  useAuthPrompt: () => ({ openAuthPrompt: mocks.openAuthPrompt }),
}));
vi.mock("@/features/moderation/api", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, submitReport: vi.fn() };
});

// Keep the page tests on the entry points: no navbar, gallery or contact menu needed.
vi.mock("@/components/layout/Navbar", () => ({ default: () => null }));
vi.mock("@/components/layout/Footer", () => ({ default: () => null }));
vi.mock("@/components/listing/ImageGallery", () => ({ default: () => <div data-testid="gallery" /> }));
vi.mock("@/features/messaging/components/ContactSellerButton", () => ({
  default: () => <div data-testid="contact-seller" />,
}));
vi.mock("@/features/produce/components/ListProduceDialog", () => ({ default: () => null }));
vi.mock("@/features/equipment/components/ListEquipmentDialog", () => ({ default: () => null }));
vi.mock("@/features/blog/components/BlogFormDialog", () => ({ default: () => null }));

vi.mock("@/features/produce/api", () => ({
  getProduce: mocks.getProduce,
  getSimilarProduce: mocks.getSimilarProduce,
  deleteProduce: mocks.deleteProduce,
}));
vi.mock("@/features/equipment/api", () => ({
  getEquipmentItem: mocks.getEquipmentItem,
  getSimilarEquipment: mocks.getSimilarEquipment,
  deleteEquipment: mocks.deleteEquipment,
}));
vi.mock("@/features/blog/api", () => ({
  getBlog: mocks.getBlog,
  deleteBlog: mocks.deleteBlog,
}));

const GUEST_REASON = "Log in or sign up to report this content.";

const loggedIn = {
  isAuthenticated: true,
  loading: false,
  isProfileComplete: true,
  user: { id: 1, name: "Rahim" },
};
const guest = { isAuthenticated: false, loading: false, isProfileComplete: false, user: null };

const seller = {
  id: 7,
  name: "Karim",
  avatar_url: null,
  district: "Dhaka",
  member_since: "2025-01-15T00:00:00.000Z",
};

const produce = {
  id: 12,
  title: "Fresh Tomatoes",
  description: "Red and ripe.",
  category: "vegetables",
  price: "200.00",
  unit: "kg",
  available_units_left: 10,
  location: "Savar",
  harvest_date: "2026-12-20",
  created_at: "2026-12-24T10:00:00.000Z",
  image_urls: [],
  seller,
  is_owner: false,
  contact: { can_chat: true, phone_available: true },
};

const equipment = {
  id: 33,
  title: "Power Tiller",
  description: "Works well.",
  category: "tillage",
  type: "for rent",
  condition: "good",
  price: "14000.00",
  location: "Gazipur",
  manufacturing_date: "2024-01-10",
  created_at: "2026-12-24T10:00:00.000Z",
  image_urls: [],
  seller,
  is_owner: false,
  contact: { can_chat: true, phone_available: true },
};

const blog = {
  id: 21,
  user_id: 7,
  blogger_name: "Karim",
  title: "Tomato tips",
  description: "Water well.",
  category: "Farming Tips",
  image_url: null,
  created_at: "2026-12-24T10:00:00.000Z",
};

function renderRoute(path, routePath, element) {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={routePath} element={element} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

async function openDialog(triggerName) {
  fireEvent.click(await screen.findByRole("button", { name: triggerName }));
  return screen.findByRole("dialog");
}

async function submitReportInDialog(dialog, reasonName) {
  fireEvent.click(within(dialog).getByRole("radio", { name: reasonName }));
  fireEvent.click(within(dialog).getByRole("button", { name: "Submit report" }));
  expect(await within(dialog).findByText("Thanks, we'll review it")).toBeTruthy();
}

describe("FE-5.3 reporting listings and blog posts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();
    mocks.useAuth.mockReturnValue(loggedIn);
    submitReport.mockResolvedValue({ id: 101, status: "pending_ai" });
    mocks.getProduce.mockResolvedValue(produce);
    mocks.getSimilarProduce.mockResolvedValue([]);
    mocks.getEquipmentItem.mockResolvedValue(equipment);
    mocks.getSimilarEquipment.mockResolvedValue([]);
    mocks.getBlog.mockResolvedValue({ success: true, data: blog });
  });

  it("reports a produce listing from its details page with only type, id, reason and details", async () => {
    renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);

    expect(await screen.findByTestId("contact-seller")).toBeTruthy();
    const dialog = await openDialog("Report listing");
    expect(within(dialog).getByText("Report listing")).toBeTruthy();
    expect(within(dialog).queryByText(/shared with our moderation team/i)).toBeNull();

    fireEvent.click(within(dialog).getByRole("radio", { name: "Scam or fraud" }));
    fireEvent.change(within(dialog).getByLabelText("More details (optional)"), {
      target: { value: "  Asks for an advance  " },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Submit report" }));

    expect(await within(dialog).findByText("Thanks, we'll review it")).toBeTruthy();
    expect(submitReport).toHaveBeenCalledTimes(1);
    expect(submitReport).toHaveBeenCalledWith({
      reportable_type: "produce",
      reportable_id: 12,
      reason: "scam_fraud",
      details: "Asks for an advance",
    });

    fireEvent.click(within(dialog).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("hides the report button on your own produce listing", async () => {
    mocks.getProduce.mockResolvedValue({ ...produce, is_owner: true });
    renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);

    expect(await screen.findByRole("button", { name: "Edit" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Report listing" })).toBeNull();
    expect(screen.queryByTestId("contact-seller")).toBeNull();
  });

  it("reports an equipment listing and hides the button from its owner", async () => {
    const { unmount } = renderRoute("/equipment/33", "/equipment/:id", <EquipmentDetailsPage />);

    const dialog = await openDialog("Report listing");
    expect(within(dialog).getByText("Report listing")).toBeTruthy();
    await submitReportInDialog(dialog, "Prohibited item");
    expect(submitReport).toHaveBeenCalledWith({
      reportable_type: "equipment",
      reportable_id: 33,
      reason: "prohibited_item",
    });
    unmount();

    submitReport.mockClear();
    mocks.getEquipmentItem.mockResolvedValue({ ...equipment, is_owner: true });
    renderRoute("/equipment/33", "/equipment/:id", <EquipmentDetailsPage />);
    expect(await screen.findByRole("button", { name: "Edit" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Report listing" })).toBeNull();
  });

  it("reports a blog post from the article and hides the button from its author", async () => {
    const { unmount } = renderRoute("/blog/21", "/blog/:id", <BlogDetailsPage />);

    const dialog = await openDialog("Report post");
    expect(within(dialog).getByText("Report post")).toBeTruthy();
    expect(within(dialog).queryByText(/shared with our moderation team/i)).toBeNull();
    await submitReportInDialog(dialog, "Inappropriate content");
    expect(submitReport).toHaveBeenCalledTimes(1);
    expect(submitReport).toHaveBeenCalledWith({
      reportable_type: "blog",
      reportable_id: 21,
      reason: "inappropriate_content",
    });
    unmount();

    submitReport.mockClear();
    mocks.useAuth.mockReturnValue({ ...loggedIn, user: { id: 7, name: "Karim" } });
    renderRoute("/blog/21", "/blog/:id", <BlogDetailsPage />);
    expect(await screen.findByRole("button", { name: "Edit Blog" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Report post" })).toBeNull();
  });

  it("shows the report buttons to guests and opens the login dialog instead of the report dialog", async () => {
    mocks.useAuth.mockReturnValue(guest);

    const produceView = renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Report listing" }));
    expect(mocks.openAuthPrompt).toHaveBeenCalledWith(GUEST_REASON);
    expect(screen.queryByRole("dialog")).toBeNull();
    produceView.unmount();

    mocks.openAuthPrompt.mockClear();
    const equipmentView = renderRoute("/equipment/33", "/equipment/:id", <EquipmentDetailsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Report listing" }));
    expect(mocks.openAuthPrompt).toHaveBeenCalledWith(GUEST_REASON);
    expect(screen.queryByRole("dialog")).toBeNull();
    equipmentView.unmount();

    mocks.openAuthPrompt.mockClear();
    renderRoute("/blog/21", "/blog/:id", <BlogDetailsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Report post" }));
    expect(mocks.openAuthPrompt).toHaveBeenCalledWith(GUEST_REASON);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(submitReport).not.toHaveBeenCalled();
  });
});
