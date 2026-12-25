import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import ProduceDetailsPage from "@/features/produce/pages/ProduceDetailsPage";
import EquipmentDetailsPage from "@/features/equipment/pages/EquipmentDetailsPage";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  openAuthPrompt: vi.fn(),
  getBlockStatus: vi.fn(),
  getProduce: vi.fn(),
  getSimilarProduce: vi.fn(),
  deleteProduce: vi.fn(),
  getEquipmentItem: vi.fn(),
  getSimilarEquipment: vi.fn(),
  deleteEquipment: vi.fn(),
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
    blockUser: vi.fn(),
    unblockUser: vi.fn(),
  };
});
// The real ContactSellerButton is under test; it only needs the messaging keys for opening a chat.
vi.mock("@/features/messaging/messagingKeysContext", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useMessagingKeys: () => ({ requestKeys: vi.fn() }) };
});
vi.mock("@/components/layout/Navbar", () => ({ default: () => null }));
vi.mock("@/components/layout/Footer", () => ({ default: () => null }));
vi.mock("@/components/listing/ImageGallery", () => ({ default: () => <div data-testid="gallery" /> }));
vi.mock("@/features/produce/components/ListProduceDialog", () => ({ default: () => null }));
vi.mock("@/features/equipment/components/ListEquipmentDialog", () => ({ default: () => null }));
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

const loggedIn = {
  isAuthenticated: true,
  loading: false,
  isProfileComplete: true,
  user: { id: 1, name: "Rahim" },
};

const seller = {
  id: 7,
  name: "Karim",
  avatar_url: null,
  district: "Dhaka",
  member_since: "2025-01-15T00:00:00.000Z",
};

// Server contact flags for a suspended seller (BE-5.3): both false, listing still returned.
const suspendedContact = { can_chat: false, phone_available: false };
const openContact = { can_chat: true, phone_available: true };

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
  contact: suspendedContact,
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
  contact: suspendedContact,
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

async function openContactMenu(triggerName) {
  fireEvent.keyDown(await screen.findByRole("button", { name: triggerName }), { key: "Enter" });
}

describe("FE-5.6 suspended sellers' listings stay visible but uninteractable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();
    mocks.useAuth.mockReturnValue(loggedIn);
    mocks.getBlockStatus.mockResolvedValue(false);
    mocks.getProduce.mockResolvedValue(produce);
    mocks.getSimilarProduce.mockResolvedValue([]);
    mocks.getEquipmentItem.mockResolvedValue(equipment);
    mocks.getSimilarEquipment.mockResolvedValue([]);
  });

  it("keeps a suspended seller's produce listing visible and offers no contact action in the menu", async () => {
    renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);

    expect(await screen.findByRole("heading", { name: "Fresh Tomatoes" })).toBeTruthy();
    await openContactMenu("Contact farmer");

    expect(await screen.findByText("This seller can't be contacted right now.")).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Chat" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Show phone number" })).toBeNull();
    expect(screen.queryByText("You blocked this user. Unblock them to contact them.")).toBeNull();
    expect(screen.getByRole("heading", { name: "Fresh Tomatoes" })).toBeTruthy();
  });

  it("does the same on a suspended seller's equipment listing", async () => {
    renderRoute("/equipment/33", "/equipment/:id", <EquipmentDetailsPage />);

    expect(await screen.findByRole("heading", { name: "Power Tiller" })).toBeTruthy();
    await openContactMenu("Contact seller");

    expect(await screen.findByText("This seller can't be contacted right now.")).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Chat" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Show phone number" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Power Tiller" })).toBeTruthy();
  });

  it("offers Chat and Show phone number when the server's contact flags allow them", async () => {
    mocks.getProduce.mockResolvedValue({ ...produce, contact: openContact });
    renderRoute("/produce/12", "/produce/:id", <ProduceDetailsPage />);

    await openContactMenu("Contact farmer");

    expect(await screen.findByRole("menuitem", { name: "Show phone number" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Chat" })).toBeTruthy();
    expect(screen.queryByText("This seller can't be contacted right now.")).toBeNull();
  });
});
