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
import AdminProducePage from "@/features/admin/pages/AdminProducePage";
import AdminEquipmentPage from "@/features/admin/pages/AdminEquipmentPage";
import AdminBlogPage from "@/features/admin/pages/AdminBlogPage";

const mocks = vi.hoisted(() => ({
  getAdminProduces: vi.fn(),
  getAdminEquipment: vi.fn(),
  getAdminBlog: vi.fn(),
  deleteAdminProduce: vi.fn(),
  deleteAdminEquipment: vi.fn(),
  deleteAdminBlog: vi.fn(),
}));

vi.mock("@/features/admin/api", () => ({ ...mocks }));

// Backend GET /api/admin/{produces,equipment,blog} rows (BE-9.4).
const produce = (overrides) => ({
  id: 12,
  title: "Fresh Rice",
  description: "Organic rice from Tangail.",
  category: "grains",
  price: "120.00",
  unit: "kg",
  available_units_left: 97,
  location: "Tangail",
  harvest_date: "2026-12-01",
  image_urls: [],
  created_at: "2026-12-26T10:00:00+00:00",
  owner: {
    id: 7,
    name: "Karim Ahmed",
    avatar_url: null,
    district: "Dhaka",
    member_since: "2026-01-15",
  },
  ...overrides,
});

const PRODUCE = produce({
  image_urls: [
    "https://res.cloudinary.com/demo/image/upload/v1/rice-1.jpg",
    "https://res.cloudinary.com/demo/image/upload/v1/rice-2.jpg",
  ],
});
const PRODUCE_OTHER = produce({
  id: 11,
  title: "Fresh Tomatoes",
  category: "vegetables",
  price: "90.00",
  unit: "kg",
  available_units_left: 20,
  location: "Rajshahi",
  harvest_date: "2026-11-20",
  image_urls: [],
  created_at: "2026-12-25T12:00:00+00:00",
  owner: {
    id: 8,
    name: "Rashed Mia",
    avatar_url: "https://example.test/rashed.jpg",
    district: "Rajshahi",
    member_since: "2026-02-20",
  },
});

const equipment = (overrides) => ({
  id: 204,
  title: "Sonalika Tractor",
  description: "Well maintained.",
  category: "tractor",
  type: "for rent",
  condition: "like new",
  price: "12500.00",
  location: "Bogura",
  manufacturing_date: "2024-03-10",
  image_urls: ["https://example.test/tractor.jpg"],
  created_at: "2026-12-25T08:30:00+00:00",
  owner: {
    id: 9,
    name: "Rafiqul Islam",
    avatar_url: "https://example.test/rafiq.jpg",
    district: "Sirajganj",
    member_since: "2026-02-01",
  },
  ...overrides,
});
const EQUIPMENT = equipment({});

const blog = (overrides) => ({
  id: 31,
  title: "Rice prices this week",
  description: "A quick look at rice prices across the country.",
  category: "Market Update",
  image_url: "https://res.cloudinary.com/demo/image/upload/v1/blog-31.jpg",
  blogger_name: "Nusrat Jahan",
  created_at: "2026-12-24T09:15:00+00:00",
  owner: {
    id: 1,
    name: "Nusrat Jahan",
    avatar_url: null,
    district: "Dhaka",
    member_since: "2026-01-01",
  },
  ...overrides,
});
const BLOG = blog({});
const BLOG_ORPHAN = blog({
  id: 30,
  title: "Weather alert for farmers",
  description: "Heavy rain expected in the north.",
  category: "Disease Alert",
  image_url: null,
  owner: null,
});

const PANEL = {
  produce: "Produce listings",
  equipment: "Equipment listings",
  blog: "Blog posts",
};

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

// Builds the { data, pagination } shape the admin list API returns.
function listResult(data, pagination = {}) {
  return {
    data,
    pagination: { current_page: 1, per_page: 20, total: data.length, last_page: 1, ...pagination },
  };
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function renderPage(entry) {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[entry]}>
        <LocationProbe />
        <Routes>
          <Route path="/admin/produce" element={<AdminProducePage />} />
          <Route path="/admin/equipment" element={<AdminEquipmentPage />} />
          <Route path="/admin/blog" element={<AdminBlogPage />} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

function renderRouter(initialEntries, initialIndex = 0) {
  const router = createMemoryRouter(
    [
      { path: "/admin/produce", element: <AdminProducePage /> },
      { path: "/admin/equipment", element: <AdminEquipmentPage /> },
      { path: "/admin/blog", element: <AdminBlogPage /> },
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

const locationText = () => screen.getByTestId("location").textContent;
const searchInput = () => screen.getByLabelText("Search");
const searchButton = () => screen.getByRole("button", { name: "Search" });
const categorySelect = () => screen.getByLabelText("Category");
const listPanel = (title) =>
  screen.getByRole("heading", { level: 2, name: title }).closest("section");
const rowItems = (title) => within(listPanel(title)).getAllByRole("listitem");
const optionPairs = (select) =>
  Array.from(select.options).map((option) => [option.value, option.textContent]);

// FE-9.6.2 / UI20: /admin/produce, /admin/equipment and /admin/blog list content with search,
// category filter and pagination in the URL; rows show a thumbnail (photo helpers), owner,
// category, key fields, a public view link and Delete with a reason + permanent-deletion warning.
describe("FE-9.6 AdminContentPages", () => {
  beforeEach(() => {
    for (const fn of Object.values(mocks)) fn.mockReset();
  });

  describe("produce", () => {
    it("shows the Produce heading, search form, category select and a loading skeleton", () => {
      mocks.getAdminProduces.mockReturnValue(deferred().promise);
      renderPage("/admin/produce");

      const heading = screen.getByRole("heading", { level: 1, name: "Produce" });
      expect(heading.className).toContain("font-display");
      expect(
        screen.getByText(
          "Browse produce listings, check their details and remove content that breaks the rules."
        )
      ).toBeTruthy();
      expect(screen.getByRole("heading", { level: 2, name: "Produce listings" })).toBeTruthy();

      expect(searchInput().getAttribute("type")).toBe("search");
      expect(searchInput().getAttribute("placeholder")).toBe("Search produce titles");
      expect(searchButton().getAttribute("type")).toBe("submit");
      expect(optionPairs(categorySelect())).toEqual([
        ["", "All categories"],
        ["fruits", "Fruits"],
        ["vegetables", "Vegetables"],
        ["grains", "Grains"],
        ["herbs", "Herbs"],
        ["dairy", "Dairy"],
        ["meat", "Meat"],
      ]);
      expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();

      const loading = screen.getByRole("status");
      expect(loading.getAttribute("aria-busy")).toBe("true");
      expect(loading.textContent).toContain("Loading produce listings");
      expect(loading.querySelector(".animate-pulse")).toBeTruthy();
      expect(screen.queryByRole("list")).toBeNull();
      expect(mocks.getAdminProduces).toHaveBeenCalledWith({ page: 1, per_page: 20 });
      expect(mocks.getAdminEquipment).not.toHaveBeenCalled();
    });

    it("reads search, category and page from the URL and ignores invalid values", async () => {
      mocks.getAdminProduces.mockResolvedValue(
        listResult([PRODUCE], { current_page: 2, total: 43, last_page: 3 })
      );
      const first = renderPage("/admin/produce?search=rice&category=grains&page=2");

      expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({
        search: "rice",
        category: "grains",
        page: 2,
        per_page: 20,
      });
      await screen.findByText("Fresh Rice");
      expect(searchInput().value).toBe("rice");
      expect(categorySelect().value).toBe("grains");
      expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy();
      expect(screen.getByText("43 matching produce listings, newest first")).toBeTruthy();
      first.unmount();

      mocks.getAdminProduces.mockResolvedValue(
        listResult([PRODUCE], { total: 43, last_page: 3 })
      );
      renderPage("/admin/produce?search=%20%20&category=not-a-category&page=0");

      expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({ page: 1, per_page: 20 });
      await screen.findByText("Fresh Rice");
      expect(searchInput().value).toBe("");
      expect(categorySelect().value).toBe("");
      expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
      expect(screen.getByText("43 produce listings, newest first")).toBeTruthy();
    });

    it("applies the search only on submit, resets to page 1 and syncs category + Clear filters", async () => {
      mocks.getAdminProduces.mockImplementation((params) =>
        Promise.resolve(
          listResult([PRODUCE], { current_page: params.page, total: 43, last_page: 3 })
        )
      );
      renderPage("/admin/produce?page=2");
      await screen.findByText("Fresh Rice");
      expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({ page: 2, per_page: 20 });

      fireEvent.change(searchInput(), { target: { value: "  rice  " } });
      expect(searchInput().value).toBe("  rice  ");
      expect(locationText()).toBe("/admin/produce?page=2");
      expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({ page: 2, per_page: 20 });

      fireEvent.click(searchButton());
      await waitFor(() => expect(locationText()).toBe("/admin/produce?search=rice"));
      await waitFor(() =>
        expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({
          search: "rice",
          page: 1,
          per_page: 20,
        })
      );
      expect(searchInput().value).toBe("rice");

      // Enter submits the same form.
      fireEvent.change(searchInput(), { target: { value: "basmati" } });
      fireEvent.submit(searchInput().closest("form"));
      await waitFor(() => expect(locationText()).toBe("/admin/produce?search=basmati"));
      await waitFor(() =>
        expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({
          search: "basmati",
          page: 1,
          per_page: 20,
        })
      );

      // Submitting the same search again changes nothing (no duplicate history entry).
      const calls = mocks.getAdminProduces.mock.calls.length;
      fireEvent.click(searchButton());
      expect(mocks.getAdminProduces.mock.calls.length).toBe(calls);
      expect(locationText()).toBe("/admin/produce?search=basmati");

      fireEvent.change(categorySelect(), { target: { value: "grains" } });
      await waitFor(() => expect(locationText()).toBe("/admin/produce?search=basmati&category=grains"));
      await waitFor(() =>
        expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({
          search: "basmati",
          category: "grains",
          page: 1,
          per_page: 20,
        })
      );
      expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
      await waitFor(() => expect(locationText()).toBe("/admin/produce"));
      await waitFor(() =>
        expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({ page: 1, per_page: 20 })
      );
      expect(searchInput().value).toBe("");
      expect(categorySelect().value).toBe("");
      expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    });

    it("paginates with Next and Previous while keeping the category filter", async () => {
      mocks.getAdminProduces.mockImplementation((params) =>
        Promise.resolve(
          listResult([PRODUCE, PRODUCE_OTHER], {
            current_page: params.page,
            total: 45,
            last_page: 3,
          })
        )
      );
      renderPage("/admin/produce?category=grains");
      await screen.findByText("Fresh Rice");

      expect(screen.getByText("45 matching produce listings, newest first")).toBeTruthy();
      expect(screen.getByText("Page 1 of 3")).toBeTruthy();
      const previous = () => screen.getByRole("button", { name: "Previous" });
      const next = () => screen.getByRole("button", { name: "Next" });
      expect(previous().disabled).toBe(true);
      expect(next().disabled).toBe(false);

      fireEvent.click(next());
      await waitFor(() => expect(locationText()).toBe("/admin/produce?category=grains&page=2"));
      await waitFor(() => expect(screen.getByText("Page 2 of 3")).toBeTruthy());
      expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({
        category: "grains",
        page: 2,
        per_page: 20,
      });

      fireEvent.click(next());
      await waitFor(() => expect(locationText()).toBe("/admin/produce?category=grains&page=3"));
      await waitFor(() => expect(screen.getByText("Page 3 of 3")).toBeTruthy());
      expect(next().disabled).toBe(true);

      fireEvent.click(previous());
      await waitFor(() => expect(locationText()).toBe("/admin/produce?category=grains&page=2"));
      await waitFor(() => expect(screen.getByText("Page 2 of 3")).toBeTruthy());
    });

    it("clamps a page past the end of a non-empty result to the last valid page with replace", async () => {
      mocks.getAdminProduces.mockImplementation((params) =>
        Promise.resolve(
          params.page > 3
            ? listResult([], { current_page: params.page, total: 45, last_page: 3 })
            : listResult(
                [PRODUCE, PRODUCE_OTHER, produce({ id: 10, title: "Third listing" })],
                { current_page: params.page, total: 45, last_page: 3 }
              )
        )
      );
      const router = renderRouter(
        ["/admin/produce", "/admin/produce?category=grains&page=9"],
        1
      );

      expect(mocks.getAdminProduces.mock.calls[0][0]).toEqual({
        category: "grains",
        page: 9,
        per_page: 20,
      });

      await waitFor(() =>
        expect(router.state.location.search).toBe("?category=grains&page=3")
      );
      await waitFor(() => expect(rowItems(PANEL.produce)).toHaveLength(3));
      expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({
        category: "grains",
        page: 3,
        per_page: 20,
      });
      expect(screen.queryByText("No produce listings match these filters.")).toBeNull();
      expect(screen.getByText("45 matching produce listings, newest first")).toBeTruthy();
      expect(screen.getByText("Page 3 of 3")).toBeTruthy();

      // The out-of-range entry was replaced (not pushed): Back returns to the earlier page.
      await act(async () => {
        await router.navigate(-1);
      });
      expect(router.state.location.pathname + router.state.location.search).toBe(
        "/admin/produce"
      );
    });

    it("renders produce rows with thumbnail, title, owner, category, key fields, posted time, view link and Delete", async () => {
      mocks.getAdminProduces.mockResolvedValue(listResult([PRODUCE, PRODUCE_OTHER]));
      renderPage("/admin/produce");
      await screen.findByText("Fresh Rice");

      const panel = listPanel(PANEL.produce);
      expect(within(panel).getByText("Item")).toBeTruthy();
      expect(within(panel).getAllByText("Posted").length).toBeGreaterThanOrEqual(1);
      const rows = within(panel).getAllByRole("listitem");
      expect(rows).toHaveLength(2);

      const first = within(rows[0]);
      // The content thumbnail is the first cell's image (the owner cell has an avatar <img> too).
      const img = rows[0].firstElementChild.querySelector("img");
      expect(img.getAttribute("src")).toBe(
        "https://res.cloudinary.com/demo/image/upload/c_limit,w_800,f_auto,q_auto/v1/rice-1.jpg"
      );
      expect(img.getAttribute("srcset")).toContain(
        "c_limit,w_400,f_auto,q_auto/v1/rice-1.jpg 400w"
      );
      expect(img.getAttribute("srcset")).toContain(
        "c_limit,w_1200,f_auto,q_auto/v1/rice-1.jpg 1200w"
      );
      expect(img.getAttribute("sizes")).toBe("80px");
      expect(img.getAttribute("loading")).toBe("lazy");

      expect(first.getByText("Fresh Rice")).toBeTruthy();
      expect(first.getByText("#12")).toBeTruthy();
      expect(first.getByText("Karim Ahmed")).toBeTruthy();
      expect(first.getByText("Dhaka")).toBeTruthy();
      expect(first.getByText("Grains")).toBeTruthy();
      expect(first.getByText("Tk 120")).toBeTruthy();
      expect(first.getByText("/ kg")).toBeTruthy();
      expect(first.getByText("97 kg available")).toBeTruthy();
      expect(first.getByText("Tangail")).toBeTruthy();
      expect(
        first.getByText(`Harvested ${formatShortDate(PRODUCE.harvest_date)}`)
      ).toBeTruthy();
      expect(first.getByText(formatShortDate(PRODUCE.created_at))).toBeTruthy();
      expect(first.getByText(formatTime(PRODUCE.created_at))).toBeTruthy();

      const view = first.getByRole("link", { name: "View Fresh Rice (opens in a new tab)" });
      expect(view.getAttribute("href")).toBe("/produce/12");
      expect(view.getAttribute("target")).toBe("_blank");
      expect(view.getAttribute("rel")).toBe("noopener noreferrer");
      expect(view.textContent).toContain("View");
      const del = first.getByRole("button", { name: "Delete Fresh Rice" });
      expect(del.textContent).toContain("Delete");

      const second = within(rows[1]);
      expect(rows[1].firstElementChild.querySelector("img")).toBeNull();
      expect(second.getByRole("img", { name: "No photo" })).toBeTruthy();
      expect(second.getByText("Fresh Tomatoes")).toBeTruthy();
      expect(second.getByText("Vegetables")).toBeTruthy();
      expect(second.getByText("Tk 90")).toBeTruthy();
      expect(second.getByRole("link", { name: "View Fresh Tomatoes (opens in a new tab)" })).toBeTruthy();
    });

    it("shows the empty, filtered-empty, singular and error states with retry", async () => {
      mocks.getAdminProduces.mockResolvedValue(listResult([], { total: 0, last_page: 1 }));
      const plain = renderPage("/admin/produce");
      await screen.findByText("No produce listings yet.");
      expect(screen.getByText("0 produce listings, newest first")).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
      expect(screen.queryByRole("list")).toBeNull();
      plain.unmount();

      mocks.getAdminProduces.mockResolvedValue(
        listResult([PRODUCE], { total: 1, last_page: 1 })
      );
      const single = renderPage("/admin/produce?category=grains");
      await screen.findByText("Fresh Rice");
      expect(screen.getByText("1 matching produce listing, newest first")).toBeTruthy();
      expect(screen.getByText("Page 1 of 1")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Previous" }).disabled).toBe(true);
      expect(screen.getByRole("button", { name: "Next" }).disabled).toBe(true);
      single.unmount();

      // A genuinely empty filter keeps its URL and page (no clamp, no extra request).
      mocks.getAdminProduces.mockResolvedValue(
        listResult([], { current_page: 2, total: 0, last_page: 1 })
      );
      const filtered = renderPage("/admin/produce?category=grains&page=2");
      await screen.findByText("No produce listings match these filters.");
      expect(locationText()).toBe("/admin/produce?category=grains&page=2");
      expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({
        category: "grains",
        page: 2,
        per_page: 20,
      });
      expect(screen.queryByText("No produce listings yet.")).toBeNull();
      filtered.unmount();

      mocks.getAdminProduces
        .mockRejectedValueOnce(apiError(500, "Content is unavailable."))
        .mockResolvedValueOnce(listResult([PRODUCE]));
      const errored = renderPage("/admin/produce?category=grains");
      const alert = await screen.findByRole("alert");
      expect(alert.textContent).toContain("Content is unavailable.");
      expect(screen.getByRole("heading", { level: 2, name: "Produce listings" })).toBeTruthy();
      const callsBefore = mocks.getAdminProduces.mock.calls.length;
      fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
      await screen.findByText("Fresh Rice");
      expect(mocks.getAdminProduces.mock.calls.length).toBe(callsBefore + 1);
      expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({
        category: "grains",
        page: 1,
        per_page: 20,
      });
      errored.unmount();

      mocks.getAdminEquipment.mockRejectedValueOnce(new Error("offline"));
      renderPage("/admin/equipment");
      const fallbackAlert = await screen.findByRole("alert");
      expect(fallbackAlert.textContent).toContain(
        "Couldn't load equipment listings. Please try again."
      );
      expect(within(fallbackAlert).getByRole("button", { name: "Try again" })).toBeTruthy();
    });
  });

  describe("equipment", () => {
    it("renders the Equipment page controls, rows and category URL filter", async () => {
      mocks.getAdminEquipment.mockResolvedValue(listResult([EQUIPMENT]));
      renderPage("/admin/equipment");
      await screen.findByText("Sonalika Tractor");

      expect(screen.getByRole("heading", { level: 1, name: "Equipment" }).className).toContain(
        "font-display"
      );
      expect(screen.getByRole("heading", { level: 2, name: "Equipment listings" })).toBeTruthy();
      expect(
        screen.getByText(
          "Browse equipment listings, check their details and remove content that breaks the rules."
        )
      ).toBeTruthy();
      expect(searchInput().getAttribute("placeholder")).toBe("Search equipment titles");
      expect(optionPairs(categorySelect())).toEqual([
        ["", "All categories"],
        ["tractor", "Tractor"],
        ["harvester", "Harvester"],
        ["tillage", "Tillage"],
        ["seeding", "Seeding"],
        ["irrigation", "Irrigation"],
      ]);
      expect(mocks.getAdminEquipment).toHaveBeenCalledWith({ page: 1, per_page: 20 });
      expect(mocks.getAdminProduces).not.toHaveBeenCalled();

      const rows = rowItems(PANEL.equipment);
      expect(rows).toHaveLength(1);
      const first = within(rows[0]);
      const img = rows[0].firstElementChild.querySelector("img");
      expect(img.getAttribute("src")).toBe("https://example.test/tractor.jpg");
      expect(img.getAttribute("srcset")).toBeNull();
      expect(first.getByText("Sonalika Tractor")).toBeTruthy();
      expect(first.getByText("#204")).toBeTruthy();
      expect(first.getByText("Rafiqul Islam")).toBeTruthy();
      expect(first.getByText("Sirajganj")).toBeTruthy();
      expect(first.getByText("Tractor")).toBeTruthy();
      expect(first.getByText("For Rent")).toBeTruthy();
      expect(first.getByText("Like New")).toBeTruthy();
      expect(first.getByText("Tk 12,500")).toBeTruthy();
      expect(first.getByText("Bogura")).toBeTruthy();
      expect(
        first.getByText(`Manufactured ${formatShortDate(EQUIPMENT.manufacturing_date)}`)
      ).toBeTruthy();
      expect(first.getByText(formatShortDate(EQUIPMENT.created_at))).toBeTruthy();
      const view = first.getByRole("link", {
        name: "View Sonalika Tractor (opens in a new tab)",
      });
      expect(view.getAttribute("href")).toBe("/equipment/204");
      expect(view.getAttribute("target")).toBe("_blank");
      expect(first.getByRole("button", { name: "Delete Sonalika Tractor" })).toBeTruthy();

      fireEvent.change(categorySelect(), { target: { value: "tractor" } });
      await waitFor(() => expect(locationText()).toBe("/admin/equipment?category=tractor"));
      await waitFor(() =>
        expect(mocks.getAdminEquipment).toHaveBeenLastCalledWith({
          category: "tractor",
          page: 1,
          per_page: 20,
        })
      );
    });
  });

  describe("blog", () => {
    it("renders the Blog page controls and rows (thumbnail, owner fallback, category chips) and URL-encodes category filters", async () => {
      mocks.getAdminBlog.mockResolvedValue(listResult([BLOG, BLOG_ORPHAN]));
      renderPage("/admin/blog");
      await screen.findByText("Rice prices this week");

      expect(screen.getByRole("heading", { level: 1, name: "Blog" }).className).toContain(
        "font-display"
      );
      expect(screen.getByRole("heading", { level: 2, name: "Blog posts" })).toBeTruthy();
      expect(
        screen.getByText(
          "Browse blog posts, check their details and remove content that breaks the rules."
        )
      ).toBeTruthy();
      expect(searchInput().getAttribute("placeholder")).toBe("Title or description");
      expect(Array.from(categorySelect().options).map((option) => option.value)).toEqual([
        "",
        "Market Update",
        "Farming Tips",
        "Policy Update",
        "Weather Update",
        "Disease Alert",
      ]);
      expect(mocks.getAdminBlog).toHaveBeenCalledWith({ page: 1, per_page: 20 });
      expect(mocks.getAdminProduces).not.toHaveBeenCalled();

      const panel = listPanel(PANEL.blog);
      expect(within(panel).getAllByText("Description").length).toBeGreaterThanOrEqual(1);
      const rows = within(panel).getAllByRole("listitem");
      expect(rows).toHaveLength(2);

      const first = within(rows[0]);
      const img = rows[0].firstElementChild.querySelector("img");
      expect(img.getAttribute("src")).toBe(
        "https://res.cloudinary.com/demo/image/upload/c_limit,w_800,f_auto,q_auto/v1/blog-31.jpg"
      );
      expect(first.getByText("Rice prices this week")).toBeTruthy();
      expect(first.getByText("#31")).toBeTruthy();
      expect(first.getByText("Nusrat Jahan")).toBeTruthy();
      expect(first.getByText("Dhaka")).toBeTruthy();
      expect(first.getByText("Market Update")).toBeTruthy();
      expect(first.getByText("A quick look at rice prices across the country.")).toBeTruthy();
      expect(first.getByText(formatShortDate(BLOG.created_at))).toBeTruthy();
      expect(first.getByText(formatTime(BLOG.created_at))).toBeTruthy();
      const view = first.getByRole("link", {
        name: "View Rice prices this week (opens in a new tab)",
      });
      expect(view.getAttribute("href")).toBe("/blog/31");
      expect(view.getAttribute("target")).toBe("_blank");
      expect(first.getByRole("button", { name: "Delete Rice prices this week" })).toBeTruthy();

      const second = within(rows[1]);
      expect(rows[1].firstElementChild.querySelector("img")).toBeNull();
      expect(second.getByRole("img", { name: "No photo" })).toBeTruthy();
      expect(second.getByText("Weather alert for farmers")).toBeTruthy();
      expect(second.getByText("Account unavailable")).toBeTruthy();
      expect(second.getByText("Disease Alert")).toBeTruthy();
      expect(second.getByText("Heavy rain expected in the north.")).toBeTruthy();

      fireEvent.change(categorySelect(), { target: { value: "Farming Tips" } });
      await waitFor(() => expect(locationText()).toBe("/admin/blog?category=Farming+Tips"));
      await waitFor(() =>
        expect(mocks.getAdminBlog).toHaveBeenLastCalledWith({
          category: "Farming Tips",
          page: 1,
          per_page: 20,
        })
      );
    });
  });

  describe("delete dialog and flow", () => {
    it("opens the produce delete dialog with the permanent-deletion warning, optional reason and Cancel", async () => {
      mocks.getAdminProduces.mockResolvedValue(listResult([PRODUCE, PRODUCE_OTHER]));
      renderPage("/admin/produce");
      await screen.findByText("Fresh Rice");

      fireEvent.click(screen.getByRole("button", { name: "Delete Fresh Rice" }));
      const dialog = await screen.findByRole("alertdialog");

      expect(within(dialog).getByRole("heading", { name: "Delete this produce listing?" })).toBeTruthy();
      expect(
        within(dialog).getByText("You are about to permanently delete this produce listing:")
      ).toBeTruthy();
      expect(within(dialog).getByText("Fresh Rice")).toBeTruthy();
      expect(within(dialog).getByText("#12")).toBeTruthy();
      expect(within(dialog).getByText("This can't be undone.")).toBeTruthy();
      expect(
        within(dialog).getByText(
          "It is removed from the public site right away. Existing report snapshots stay as they are."
        )
      ).toBeTruthy();

      const reason = within(dialog).getByLabelText("Reason (optional)");
      expect(reason.tagName).toBe("TEXTAREA");
      expect(reason.getAttribute("maxlength")).toBe("500");
      expect(reason.getAttribute("placeholder")).toBe("Why are you deleting this listing?");
      expect(within(dialog).getByText("0/500")).toBeTruthy();
      expect(
        within(dialog).getByText("Stored in the activity log. Up to 500 characters.")
      ).toBeTruthy();

      fireEvent.change(reason, { target: { value: "Spam listing." } });
      expect(within(dialog).getByText(`${"Spam listing.".length}/500`)).toBeTruthy();

      fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(mocks.deleteAdminProduce).not.toHaveBeenCalled();
      expect(screen.queryByRole("status")).toBeNull();
      expect(rowItems(PANEL.produce)).toHaveLength(2);
    });

    it("sends the trimmed reason, removes the row, shows a notice and updates the count without refetching", async () => {
      mocks.getAdminProduces.mockResolvedValue(
        listResult([PRODUCE, PRODUCE_OTHER], { total: 2, last_page: 1 })
      );
      mocks.deleteAdminProduce.mockResolvedValue(undefined);
      renderPage("/admin/produce");
      await screen.findByText("Fresh Rice");
      expect(screen.getByText("2 produce listings, newest first")).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Delete Fresh Rice" }));
      const dialog = await screen.findByRole("alertdialog");
      fireEvent.change(within(dialog).getByLabelText("Reason (optional)"), {
        target: { value: "  Spam listing.  " },
      });
      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(mocks.deleteAdminProduce).toHaveBeenCalledTimes(1);
      expect(mocks.deleteAdminProduce).toHaveBeenCalledWith(12, { reason: "Spam listing." });
      expect(mocks.getAdminProduces).toHaveBeenCalledTimes(1);

      const notice = screen.getByText('"Fresh Rice" was deleted.');
      expect(notice.closest('[role="status"]')).toBeTruthy();
      expect(screen.queryByText("Fresh Rice")).toBeNull();
      expect(screen.getByText("Fresh Tomatoes")).toBeTruthy();
      expect(screen.getByText("1 produce listing, newest first")).toBeTruthy();
      expect(rowItems(PANEL.produce)).toHaveLength(1);
    });

    it("omits a blank reason and shows the busy state while deleting", async () => {
      mocks.getAdminProduces.mockResolvedValue(listResult([PRODUCE, PRODUCE_OTHER]));
      const pending = deferred();
      mocks.deleteAdminProduce.mockReturnValue(pending.promise);
      renderPage("/admin/produce");
      await screen.findByText("Fresh Rice");

      fireEvent.click(screen.getByRole("button", { name: "Delete Fresh Rice" }));
      const dialog = await screen.findByRole("alertdialog");
      fireEvent.change(within(dialog).getByLabelText("Reason (optional)"), {
        target: { value: "   " },
      });
      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

      const busy = await within(dialog).findByRole("button", { name: "Deleting…" });
      expect(busy.disabled).toBe(true);
      expect(within(dialog).getByRole("button", { name: "Cancel" }).disabled).toBe(true);
      expect(mocks.deleteAdminProduce).toHaveBeenCalledTimes(1);
      expect(mocks.deleteAdminProduce).toHaveBeenCalledWith(12, {});

      await act(async () => {
        pending.resolve(undefined);
      });
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(screen.getByText('"Fresh Rice" was deleted.')).toBeTruthy();
      expect(screen.queryByText("Fresh Rice")).toBeNull();
    });

    it("rejects a reason over 500 characters without calling the API", async () => {
      mocks.getAdminProduces.mockResolvedValue(listResult([PRODUCE]));
      renderPage("/admin/produce");
      await screen.findByText("Fresh Rice");

      fireEvent.click(screen.getByRole("button", { name: "Delete Fresh Rice" }));
      const dialog = await screen.findByRole("alertdialog");
      fireEvent.change(within(dialog).getByLabelText("Reason (optional)"), {
        target: { value: "x".repeat(501) },
      });
      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

      expect((await within(dialog).findByRole("alert")).textContent).toBe(
        "Keep the reason to 500 characters or fewer."
      );
      expect(mocks.deleteAdminProduce).not.toHaveBeenCalled();
      expect(screen.getByRole("alertdialog")).toBeTruthy();
    });

    it("keeps the row and the dialog open on a delete error, then removes the row when retried", async () => {
      mocks.getAdminProduces.mockResolvedValue(listResult([PRODUCE]));
      mocks.deleteAdminProduce
        .mockRejectedValueOnce(apiError(500, "Server error."))
        .mockResolvedValueOnce(undefined);
      renderPage("/admin/produce");
      await screen.findByText("Fresh Rice");

      fireEvent.click(screen.getByRole("button", { name: "Delete Fresh Rice" }));
      const dialog = await screen.findByRole("alertdialog");
      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

      expect((await within(dialog).findByRole("alert")).textContent).toBe("Server error.");
      expect(screen.getByRole("alertdialog")).toBeTruthy();
      // The row title is still rendered behind the dialog (which also restates it).
      expect(screen.getAllByText("Fresh Rice").length).toBe(2);
      expect(screen.queryByRole("status")).toBeNull();

      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(mocks.deleteAdminProduce).toHaveBeenCalledTimes(2);
      expect(screen.queryByText("Fresh Rice")).toBeNull();
      expect(screen.getByText('"Fresh Rice" was deleted.')).toBeTruthy();
    });

    it("falls back to the generic delete error copy when the API gives no message", async () => {
      mocks.getAdminProduces.mockResolvedValue(listResult([PRODUCE]));
      mocks.deleteAdminProduce.mockRejectedValueOnce({ response: { status: 500, data: {} } });
      renderPage("/admin/produce");
      await screen.findByText("Fresh Rice");

      fireEvent.click(screen.getByRole("button", { name: "Delete Fresh Rice" }));
      const dialog = await screen.findByRole("alertdialog");
      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

      expect((await within(dialog).findByRole("alert")).textContent).toBe(
        "Couldn't delete this produce listing. Please try again."
      );
      expect(mocks.deleteAdminProduce).toHaveBeenCalledTimes(1);
      expect(screen.getAllByText("Fresh Rice").length).toBe(2);
    });

    it("deletes an equipment listing through deleteAdminEquipment with its own dialog copy", async () => {
      mocks.getAdminEquipment.mockResolvedValue(
        listResult([EQUIPMENT, equipment({ id: 205, title: "Power Tiller", image_urls: [] })])
      );
      mocks.deleteAdminEquipment.mockResolvedValue(undefined);
      renderPage("/admin/equipment");
      await screen.findByText("Sonalika Tractor");

      fireEvent.click(screen.getByRole("button", { name: "Delete Sonalika Tractor" }));
      const dialog = await screen.findByRole("alertdialog");
      expect(
        within(dialog).getByRole("heading", { name: "Delete this equipment listing?" })
      ).toBeTruthy();
      expect(
        within(dialog).getByText("You are about to permanently delete this equipment listing:")
      ).toBeTruthy();
      expect(
        within(dialog).getByLabelText("Reason (optional)").getAttribute("placeholder")
      ).toBe("Why are you deleting this listing?");
      fireEvent.change(within(dialog).getByLabelText("Reason (optional)"), {
        target: { value: "Wrong category." },
      });
      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(mocks.deleteAdminEquipment).toHaveBeenCalledTimes(1);
      expect(mocks.deleteAdminEquipment).toHaveBeenCalledWith(204, {
        reason: "Wrong category.",
      });
      expect(mocks.deleteAdminProduce).not.toHaveBeenCalled();
      expect(mocks.deleteAdminBlog).not.toHaveBeenCalled();
      expect(screen.getByText('"Sonalika Tractor" was deleted.')).toBeTruthy();
      expect(screen.queryByText("Sonalika Tractor")).toBeNull();
      expect(screen.getByText("Power Tiller")).toBeTruthy();
      expect(screen.getByText("1 equipment listing, newest first")).toBeTruthy();
    });

    it("uses deleteAdminBlog for blog posts, keeps the row on an error and falls back to the blog error copy", async () => {
      mocks.getAdminBlog.mockResolvedValue(listResult([BLOG]));
      mocks.deleteAdminBlog.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(undefined);
      renderPage("/admin/blog");
      await screen.findByText("Rice prices this week");

      fireEvent.click(screen.getByRole("button", { name: "Delete Rice prices this week" }));
      const dialog = await screen.findByRole("alertdialog");
      expect(within(dialog).getByRole("heading", { name: "Delete this blog post?" })).toBeTruthy();
      expect(
        within(dialog).getByText("You are about to permanently delete this blog post:")
      ).toBeTruthy();
      expect(
        within(dialog).getByLabelText("Reason (optional)").getAttribute("placeholder")
      ).toBe("Why are you deleting this post?");
      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

      expect((await within(dialog).findByRole("alert")).textContent).toBe(
        "Couldn't delete this post. Please try again."
      );
      expect(screen.getAllByText("Rice prices this week").length).toBe(2);
      expect(mocks.deleteAdminBlog).toHaveBeenCalledWith(31, {});

      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(mocks.deleteAdminBlog).toHaveBeenCalledTimes(2);
      expect(mocks.deleteAdminProduce).not.toHaveBeenCalled();
      expect(mocks.deleteAdminEquipment).not.toHaveBeenCalled();
      expect(screen.queryByText("Rice prices this week")).toBeNull();
      expect(screen.getByText('"Rice prices this week" was deleted.')).toBeTruthy();
      expect(screen.getByText("No blog posts yet.")).toBeTruthy();
      expect(screen.getByText("0 blog posts, newest first")).toBeTruthy();
    });

    it("steps back to the previous page when the last row of a later page is deleted", async () => {
      const pageOneRows = Array.from({ length: 20 }, (_, index) =>
        produce({ id: 100 - index, title: `Listing ${index + 1}` })
      );
      mocks.getAdminProduces.mockImplementation((params) =>
        Promise.resolve(
          params.page === 2
            ? listResult([PRODUCE], { current_page: 2, total: 21, last_page: 2 })
            : listResult(pageOneRows, { current_page: 1, total: 20, last_page: 1 })
        )
      );
      mocks.deleteAdminProduce.mockResolvedValue(undefined);
      renderPage("/admin/produce?page=2");
      await screen.findByText("Fresh Rice");
      expect(screen.getByText("21 produce listings, newest first")).toBeTruthy();
      expect(screen.getByText("Page 2 of 2")).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Delete Fresh Rice" }));
      const dialog = await screen.findByRole("alertdialog");
      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

      await waitFor(() => expect(locationText()).toBe("/admin/produce"));
      await waitFor(() => expect(rowItems(PANEL.produce)).toHaveLength(20));
      expect(mocks.getAdminProduces).toHaveBeenCalledTimes(2);
      expect(mocks.getAdminProduces).toHaveBeenLastCalledWith({ page: 1, per_page: 20 });
      expect(screen.getByText("20 produce listings, newest first")).toBeTruthy();
      expect(screen.getByText("Page 1 of 1")).toBeTruthy();
      expect(screen.getByText('"Fresh Rice" was deleted.')).toBeTruthy();
      expect(screen.queryByText("Fresh Rice")).toBeNull();
    });

    it("shows the empty state after deleting the only row on page 1", async () => {
      mocks.getAdminProduces.mockResolvedValue(
        listResult([PRODUCE], { total: 1, last_page: 1 })
      );
      mocks.deleteAdminProduce.mockResolvedValue(undefined);
      renderPage("/admin/produce");
      await screen.findByText("Fresh Rice");
      expect(screen.getByText("1 produce listing, newest first")).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Delete Fresh Rice" }));
      const dialog = await screen.findByRole("alertdialog");
      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(screen.getByText("No produce listings yet.")).toBeTruthy();
      expect(screen.getByText("0 produce listings, newest first")).toBeTruthy();
      expect(screen.getByText('"Fresh Rice" was deleted.')).toBeTruthy();
      expect(screen.queryByRole("list")).toBeNull();
      expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
      expect(mocks.getAdminProduces).toHaveBeenCalledTimes(1);
    });
  });
});
