import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import ProduceDetailsPage from "@/features/produce/pages/ProduceDetailsPage";
import EquipmentDetailsPage from "@/features/equipment/pages/EquipmentDetailsPage";
import BlogDetailsPage from "@/features/blog/pages/BlogDetailsPage";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  openAuthPrompt: vi.fn(),
  getBlockStatus: vi.fn(),
  blockUser: vi.fn(),
  unblockUser: vi.fn(),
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
  return {
    ...actual,
    getBlockStatus: mocks.getBlockStatus,
    blockUser: mocks.blockUser,
    unblockUser: mocks.unblockUser,
    submitReport: vi.fn(),
  };
});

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

const CONTACT_NOTE = "You blocked this user. Unblock them to contact them.";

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

async function confirmBlock(name = "Karim") {
  fireEvent.click(await screen.findByRole("button", { name: "Block user" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(within(dialog).getByText(`Block ${name}?`)).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Block user" }));
  return dialog;
}

describe("FE-5.5 block / unblock on listing details and the blog author", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();
    mocks.useAuth.mockReturnValue(loggedIn);
    mocks.getBlockStatus.mockResolvedValue(false);
    mocks.blockUser.mockResolvedValue(true);
    mocks.unblockUser.mockResolvedValue(false);
    mocks.getProduce.mockResolvedValue(produce);
    mocks.getSimilarProduce.mockResolvedValue([]);
    mocks.getEquipmentItem.mockResolvedValue(equipment);
    mocks.getSimilarEquipment.mockResolvedValue([]);
    mocks.getBlog.mockResolvedValue({ success: true, data: blog });
  });

  it("reads the seller's block status for a logged-in visitor and puts the quiet Block user button inside the seller card", async () => {
    renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);

    expect(await screen.findByTestId("contact-seller")).toBeTruthy();
    await waitFor(() => expect(mocks.getBlockStatus).toHaveBeenCalledWith(7));
    const sellerCard = screen.getByText("Karim").closest("section");
    const blockButton = await within(sellerCard).findByRole("button", { name: "Block user" });
    expect(blockButton.querySelector(".lucide-ban")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Report listing" })).toBeTruthy();
    expect(screen.queryByText(CONTACT_NOTE)).toBeNull();
  });

  it("replaces the Contact seller button with a clear note box when I blocked the seller, keeping the listing visible", async () => {
    mocks.getBlockStatus.mockResolvedValue(true);
    renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);

    expect(await screen.findByRole("button", { name: "Unblock user" })).toBeTruthy();
    expect(screen.getByText(CONTACT_NOTE)).toBeTruthy();
    expect(screen.queryByTestId("contact-seller")).toBeNull();
    expect(screen.getByRole("heading", { name: "Fresh Tomatoes" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Report listing" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Block user" })).toBeNull();
  });

  it("blocks after confirmation: calls blockUser, swaps in the note box and refreshes the listing from the server", async () => {
    renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);
    expect(await screen.findByTestId("contact-seller")).toBeTruthy();

    fireEvent.click(await screen.findByRole("button", { name: "Block user" }));
    let dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Block Karim?")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(mocks.blockUser).not.toHaveBeenCalled();

    dialog = await confirmBlock();
    await waitFor(() => expect(mocks.blockUser).toHaveBeenCalledWith(7));
    expect(await screen.findByText(CONTACT_NOTE)).toBeTruthy();
    expect(screen.queryByTestId("contact-seller")).toBeNull();
    expect(screen.getByRole("button", { name: "Unblock user" })).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await waitFor(() => expect(mocks.getProduce).toHaveBeenCalledTimes(2));
    expect(mocks.unblockUser).not.toHaveBeenCalled();
  });

  it("keeps the confirmation open with the error when blocking fails", async () => {
    mocks.blockUser.mockRejectedValueOnce({ response: { data: { error: "User not found." } } });
    renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);

    const dialog = await confirmBlock();
    expect(await within(dialog).findByRole("alert")).toHaveProperty("textContent", "User not found.");
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(screen.queryByText(CONTACT_NOTE)).toBeNull();
    expect(screen.getByTestId("contact-seller")).toBeTruthy();
    expect(mocks.getProduce).toHaveBeenCalledTimes(1);
  });

  it("unblocks at once from the seller card and refreshes the listing so contact is possible again", async () => {
    mocks.getBlockStatus.mockResolvedValue(true);
    renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);
    expect(await screen.findByText(CONTACT_NOTE)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Unblock user" }));

    await waitFor(() => expect(mocks.unblockUser).toHaveBeenCalledWith(7));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(await screen.findByTestId("contact-seller")).toBeTruthy();
    expect(screen.queryByText(CONTACT_NOTE)).toBeNull();
    expect(screen.getByRole("button", { name: "Block user" })).toBeTruthy();
    await waitFor(() => expect(mocks.getProduce).toHaveBeenCalledTimes(2));
  });

  it("does the same on an equipment details page (blocked note + Unblock refreshes the equipment listing)", async () => {
    mocks.getBlockStatus.mockResolvedValue(true);
    renderRoute("/equipment/33", "/equipment/:id", <EquipmentDetailsPage />);

    expect(await screen.findByText(CONTACT_NOTE)).toBeTruthy();
    expect(screen.queryByTestId("contact-seller")).toBeNull();
    expect(screen.getByRole("heading", { name: "Power Tiller" })).toBeTruthy();
    await waitFor(() => expect(mocks.getBlockStatus).toHaveBeenCalledWith(7));

    fireEvent.click(screen.getByRole("button", { name: "Unblock user" }));

    await waitFor(() => expect(mocks.unblockUser).toHaveBeenCalledWith(7));
    expect(await screen.findByTestId("contact-seller")).toBeTruthy();
    expect(screen.queryByText(CONTACT_NOTE)).toBeNull();
    await waitFor(() => expect(mocks.getEquipmentItem).toHaveBeenCalledTimes(2));
  });

  it("hides the block control from guests and the owner, without asking the API for block status", async () => {
    mocks.useAuth.mockReturnValue(guest);
    const guestView = renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);
    expect(await screen.findByTestId("contact-seller")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Report listing" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Block user" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Unblock user" })).toBeNull();
    expect(mocks.getBlockStatus).not.toHaveBeenCalled();
    guestView.unmount();

    mocks.useAuth.mockReturnValue(loggedIn);
    mocks.getProduce.mockResolvedValue({ ...produce, is_owner: true });
    renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);
    expect(await screen.findByRole("button", { name: "Edit" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Block user" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Unblock user" })).toBeNull();
    expect(mocks.getBlockStatus).not.toHaveBeenCalled();
  });

  it("reads the blog author's block status and puts the quiet Block / Unblock button in the bottom row alongside Report post", async () => {
    renderRoute("/blog/21", "/blog/:id", <BlogDetailsPage />);

    const reportButton = await screen.findByRole("button", { name: "Report post" });
    const blockButton = await screen.findByRole("button", { name: "Block user" });
    expect(mocks.getBlockStatus).toHaveBeenCalledWith(7);
    // Same action row: [BlockUserButton wrapper] and Report post share one parent, with Block on the left.
    const row = reportButton.parentElement;
    expect(blockButton.parentElement.parentElement).toBe(row);
    expect(row.firstElementChild.contains(blockButton)).toBe(true);
    expect(row.lastElementChild).toBe(reportButton);

    fireEvent.click(blockButton);
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Block user" }));
    await waitFor(() => expect(mocks.blockUser).toHaveBeenCalledWith(7));
    const unblockButton = await screen.findByRole("button", { name: "Unblock user" });
    expect(screen.queryByRole("button", { name: "Block user" })).toBeNull();
    expect(screen.getByRole("button", { name: "Report post" })).toBeTruthy();

    fireEvent.click(unblockButton);
    await waitFor(() => expect(mocks.unblockUser).toHaveBeenCalledWith(7));
    expect(await screen.findByRole("button", { name: "Block user" })).toBeTruthy();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("hides the blog author's block control from guests and the author, without asking for block status", async () => {
    mocks.useAuth.mockReturnValue(guest);
    const guestView = renderRoute("/blog/21", "/blog/:id", <BlogDetailsPage />);
    expect(await screen.findByRole("button", { name: "Report post" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Block user" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Unblock user" })).toBeNull();
    expect(mocks.getBlockStatus).not.toHaveBeenCalled();
    guestView.unmount();

    mocks.useAuth.mockReturnValue({ ...loggedIn, user: { id: 7, name: "Karim" } });
    renderRoute("/blog/21", "/blog/:id", <BlogDetailsPage />);
    expect(await screen.findByRole("button", { name: "Edit Blog" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Block user" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Unblock user" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Report post" })).toBeNull();
    expect(mocks.getBlockStatus).not.toHaveBeenCalled();
  });
});
