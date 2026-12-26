import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import EquipmentCard from "@/features/equipment/components/EquipmentCard";
import EquipmentCardSkeleton from "@/features/equipment/components/EquipmentCardSkeleton";

// Leaf components are replaced so the test stays on the card itself; the buyer CTA must be
// the marketCard variant of ContactSellerButton.
vi.mock("@/features/messaging/components/ContactSellerButton", () => ({
  default: ({ listingType, variant }) => (
    <div data-testid="contact-seller" data-listing-type={listingType} data-variant={variant} />
  ),
}));
vi.mock("@/components/listing/ListingOwnerActions", () => ({
  default: ({ variant }) => (
    <div data-testid="owner-actions" data-variant={variant}>
      <button type="button">Edit</button>
      <button type="button">Delete</button>
    </div>
  ),
}));
vi.mock("@/features/equipment/components/ListEquipmentDialog", () => ({
  default: () => null,
  ListEquipmentDialog: () => null,
}));

const equipment = {
  id: 33,
  title: "Power Tiller 2W",
  description: "Well maintained power tiller with spare blades, ready for the season.",
  category: "tractor",
  condition: "used",
  type: "for rent",
  price: "14000.00",
  location: "Savar, Dhaka",
  // Local noon as ISO: always formats to 3 Nov 2026 in the test runner's timezone.
  manufacturing_date: new Date(2026, 10, 3, 12).toISOString(),
  image_urls: ["https://res.cloudinary.com/demo/image/upload/v1/tiller.jpg"],
  seller: {
    id: 7,
    name: "Karim",
    avatar_url: null,
    district: "Dhaka",
    member_since: "2025-01-15T00:00:00.000Z",
  },
  is_owner: false,
  contact: { can_chat: true, phone_available: true },
};

function renderCard(overrides = {}, cardProps = {}) {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<EquipmentCard equipment={{ ...equipment, ...overrides }} {...cardProps} />} />
          <Route path="/equipment/:id" element={<div>Equipment details page</div>} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

describe("FE-8.3 EquipmentCard (grid)", () => {
  it("is a plain article shell with the market-board classes and focus styles", () => {
    renderCard();
    const card = screen.getByRole("link", { name: "Power Tiller 2W" });

    expect(card.tagName).toBe("ARTICLE");
    expect(card.getAttribute("tabindex")).toBe("0");
    for (const cls of [
      "group",
      "relative",
      "flex",
      "h-full",
      "cursor-pointer",
      "flex-col",
      "overflow-hidden",
      "rounded-2xl",
      "border",
      "border-gray-300",
      "bg-surface",
      "shadow-card",
      "transition-[box-shadow,transform,border-color]",
      "duration-200",
      "hover:-translate-y-0.5",
      "hover:border-green-600/60",
      "hover:shadow-card-hover",
      "focus-visible:outline-2",
      "focus-visible:outline-offset-2",
      "focus-visible:outline-green-600",
      "motion-reduce:transition-none",
      "motion-reduce:hover:translate-y-0",
    ]) {
      expect(card.className, cls).toContain(cls);
    }
  });

  it("shows the category tint chip left and the solid condition pill right over the photo", () => {
    renderCard();
    const chip = screen.getByText("Tractor");

    expect(chip.className).toContain("inline-flex");
    expect(chip.className).toContain("items-center");
    expect(chip.className).toContain("gap-1.5");
    expect(chip.className).toContain("rounded-full");
    expect(chip.className).toContain("px-2.5");
    expect(chip.className).toContain("text-[11px]");
    expect(chip.className).toContain("font-semibold");
    expect(chip.className).toContain("ring-1");
    expect(chip.className).toContain("ring-inset");
    expect(chip.className).toContain("backdrop-blur-sm");
    // Tractor -> harvest tint from categoryTheme.js
    expect(chip.className).toContain("bg-harvest-100");
    expect(chip.className).toContain("text-harvest-700");
    expect(chip.className).toContain("ring-harvest-500/30");
    expect(chip.querySelector(".bg-current")).toBeTruthy();

    const pill = screen.getByText("Used");
    expect(pill.className).toContain("inline-flex");
    expect(pill.className).toContain("items-center");
    expect(pill.className).toContain("rounded-full");
    expect(pill.className).toContain("px-2.5");
    expect(pill.className).toContain("text-[11px]");
    expect(pill.className).toContain("font-semibold");
    expect(pill.className).toContain("text-white");
    expect(pill.className).toContain("shadow-sm");
    expect(pill.className).toContain("backdrop-blur-sm");
    // Existing EQUIPMENT_CONDITION_COLORS value for "used".
    expect(pill.style.backgroundColor).toBe("rgb(245, 158, 11)");

    const overlay = chip.parentElement;
    expect(overlay.className).toContain("pointer-events-none");
    expect(overlay.className).toContain("absolute");
    expect(overlay.className).toContain("inset-x-3");
    expect(overlay.className).toContain("top-3");
    expect(overlay.className).toContain("flex");
    expect(overlay.className).toContain("items-start");
    expect(overlay.className).toContain("justify-between");
    expect(overlay.className).toContain("gap-2");
    expect(pill.parentElement).toBe(overlay);
  });

  it("falls back to neutral grey for an unknown condition", () => {
    renderCard({ condition: "refurbished" });
    const pill = screen.getByText("Refurbished");
    expect(pill.style.backgroundColor).toBe("rgb(107, 114, 128)");
  });

  it("renders the title with the 2-line clamp, price without trailing zeros and the 2-line description", () => {
    renderCard();
    const title = screen.getByRole("heading", { level: 3, name: "Power Tiller 2W" });
    expect(title.className).toContain("line-clamp-2");
    expect(title.className).toContain("min-h-[2.6em]");
    expect(title.className).toContain("font-display");
    expect(title.className).toContain("text-[19px]");
    expect(title.className).toContain("font-semibold");
    expect(title.className).toContain("leading-snug");
    expect(title.className).toContain("tracking-[-0.01em]");
    expect(title.className).toContain("text-gray-900");

    const price = screen.getByText("Tk 14,000");
    expect(price.className).toContain("font-display");
    expect(price.className).toContain("text-[26px]");
    expect(price.className).toContain("font-bold");
    expect(price.className).toContain("leading-none");
    expect(price.className).toContain("tracking-[-0.02em]");
    expect(price.className).toContain("tabular-nums");
    expect(price.className).toContain("text-gray-900");
    // No unit or rent period beside the price (FQ3).
    const priceRow = price.parentElement;
    expect(priceRow.textContent.trim()).toBe("Tk 14,000");
    expect(priceRow.className).toContain("mt-1.5");
    expect(priceRow.className).toContain("flex-wrap");
    expect(priceRow.className).toContain("items-baseline");
    expect(priceRow.className).toContain("gap-x-1.5");

    const description = screen.getByText(equipment.description);
    expect(description.className).toContain("line-clamp-2");
    expect(description.className).toContain("min-h-12");
    expect(description.className).toContain("text-sm");
    expect(description.className).toContain("leading-6");
    expect(description.className).toContain("text-gray-600");
    expect(description.className).not.toContain("line-clamp-3");
  });

  it("shows location, manufactured date and type in the hairline footer", () => {
    const { container } = renderCard();

    const location = screen.getByText("Savar, Dhaka");
    expect(location.className).toContain("truncate");
    expect(location.parentElement.className).toContain("flex");
    expect(location.parentElement.className).toContain("items-center");
    expect(location.parentElement.className).toContain("gap-1.5");
    expect(location.parentElement.className).toContain("text-[13px]");
    expect(location.parentElement.className).toContain("font-medium");
    expect(location.parentElement.className).toContain("text-gray-700");

    const manufactured = screen.getByText("Manufactured 3 Nov 2026");
    const metaRow = manufactured.parentElement;
    expect(metaRow.className).toContain("mt-1.5");
    expect(metaRow.className).toContain("flex-wrap");
    expect(metaRow.className).toContain("items-center");
    expect(metaRow.className).toContain("gap-x-4");
    expect(metaRow.className).toContain("gap-y-1");
    expect(metaRow.className).toContain("text-[13px]");
    expect(metaRow.className).toContain("text-gray-600");
    expect(screen.getByText("For Rent")).toBeTruthy();

    const footerInner = location.closest(".border-t");
    expect(footerInner.className).toContain("border-gray-200");
    expect(footerInner.className).toContain("pt-3.5");
    expect(footerInner.parentElement.className).toContain("mt-auto");
    expect(footerInner.parentElement.className).toContain("pt-4");

    expect(container.querySelector(".lucide-map-pin")).toBeTruthy();
    expect(container.querySelector(".lucide-calendar")).toBeTruthy();
    expect(container.querySelector(".lucide-tag")).toBeTruthy();
  });

  it("omits the manufactured date when it is missing or invalid", () => {
    const first = renderCard({ manufacturing_date: null });
    expect(screen.queryByText(/Manufactured/)).toBeNull();
    expect(first.container.querySelector(".lucide-calendar")).toBeNull();
    expect(screen.getByText("Savar, Dhaka")).toBeTruthy();
    expect(screen.getByText("For Rent")).toBeTruthy();
    first.unmount();

    const second = renderCard({ manufacturing_date: "not-a-date" });
    expect(screen.queryByText(/Manufactured/)).toBeNull();
    expect(second.container.querySelector(".lucide-calendar")).toBeNull();
  });

  it("shows a photo through cardPhotoProps with the hover zoom", () => {
    const { container } = renderCard();
    const img = screen.getByRole("img", { name: "Power Tiller 2W" });

    expect(img.tagName).toBe("IMG");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("src")).toContain("c_limit,w_800,f_auto,q_auto");
    expect(img.getAttribute("srcset")).toContain("400w");
    expect(img.className).toContain("h-full");
    expect(img.className).toContain("w-full");
    expect(img.className).toContain("object-cover");
    expect(img.className).toContain("transition-transform");
    expect(img.className).toContain("duration-300");
    expect(img.className).toContain("group-hover:scale-[1.03]");
    expect(img.className).toContain("motion-reduce:transition-none");
    expect(img.className).toContain("motion-reduce:group-hover:scale-100");
    expect(container.querySelector(".lucide-tractor")).toBeNull();
  });

  it("shows a centered Tractor placeholder instead of a broken image when there are no photos", () => {
    const { unmount, container } = renderCard({ image_urls: [] });
    expect(container.querySelector("img")).toBeNull();
    const placeholder = screen.getByRole("img", { name: "No photo" });
    expect(placeholder.className).toContain("flex");
    expect(placeholder.className).toContain("h-full");
    expect(placeholder.className).toContain("w-full");
    expect(placeholder.className).toContain("items-center");
    expect(placeholder.className).toContain("justify-center");
    expect(placeholder.className).toContain("bg-soil-100");
    expect(placeholder.className).toContain("text-soil-700");
    expect(placeholder.querySelector(".lucide-tractor")).toBeTruthy();
    unmount();

    const second = renderCard({ image_urls: undefined });
    expect(second.container.querySelector("img")).toBeNull();
    expect(second.container.querySelector(".lucide-tractor")).toBeTruthy();
  });

  it("opens the details page on Enter and Space", () => {
    const first = renderCard();
    const card = screen.getByRole("link", { name: "Power Tiller 2W" });
    fireEvent.keyDown(card, { key: "Enter" });
    expect(screen.getByText("Equipment details page")).toBeTruthy();
    first.unmount();

    renderCard();
    fireEvent.keyDown(screen.getByRole("link", { name: "Power Tiller 2W" }), { key: " " });
    expect(screen.getByText("Equipment details page")).toBeTruthy();
  });

  it("opens the details page on click", () => {
    renderCard();
    fireEvent.click(screen.getByRole("link", { name: "Power Tiller 2W" }));
    expect(screen.getByText("Equipment details page")).toBeTruthy();
  });

  it("shows the marketCard ContactSellerButton for buyers", () => {
    renderCard();
    const contact = screen.getByTestId("contact-seller");
    expect(contact.dataset.variant).toBe("marketCard");
    expect(contact.dataset.listingType).toBe("equipment");
    expect(screen.queryByTestId("owner-actions")).toBeNull();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  });

  it("shows Edit / Delete for the owner instead of the contact button", () => {
    renderCard({ is_owner: true });
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Delete" })).toBeTruthy();
    expect(screen.getByTestId("owner-actions").dataset.variant).toBe("card");
    expect(screen.queryByTestId("contact-seller")).toBeNull();
  });
});

describe("FE-8.5 EquipmentCard list layout", () => {
  it("grid layout is the default and adds none of the list-mode md: classes", () => {
    renderCard();
    const card = screen.getByRole("link", { name: "Power Tiller 2W" });

    expect(card.className).not.toContain("md:flex-row");
    for (const cls of [
      "md:aspect-auto",
      "md:w-64",
      "lg:w-80",
      "md:rounded-l-2xl",
      "md:rounded-tr-none",
      "md:p-6",
      "md:w-48",
      "md:w-auto",
      "md:text-right",
      "md:gap-8",
      "md:gap-6",
      "md:flex",
      "md:items-end",
      "md:justify-between",
    ]) {
      expect(card.querySelector(`[class*="${cls}"]`), cls).toBeNull();
    }
    expect(card.firstElementChild.className).toContain("aspect-[4/3]");
    expect(card.firstElementChild.className).toContain("rounded-t-2xl");
  });

  it("layout='list' makes the card horizontal from md up with split title/price and a capped buyer action", () => {
    renderCard({}, { layout: "list" });
    const card = screen.getByRole("link", { name: "Power Tiller 2W" });
    expect(card.className).toContain("md:flex-row");
    expect(card.className).toContain("flex-col");
    expect(card.className).toContain("overflow-hidden");

    const media = card.firstElementChild;
    for (const cls of [
      "relative",
      "aspect-[4/3]",
      "overflow-hidden",
      "rounded-t-2xl",
      "bg-gray-100",
      "md:aspect-auto",
      "md:w-64",
      "md:shrink-0",
      "md:self-stretch",
      "md:rounded-l-2xl",
      "md:rounded-tr-none",
      "lg:w-80",
    ]) {
      expect(media.className, cls).toContain(cls);
    }
    const img = screen.getByRole("img", { name: "Power Tiller 2W" });
    expect(img.className).toContain("h-full");
    expect(img.className).toContain("w-full");
    expect(img.className).toContain("object-cover");
    expect(img.className).toContain("group-hover:scale-[1.03]");
    // Tags stay over the media.
    const overlay = screen.getByText("Tractor").parentElement;
    expect(overlay.parentElement).toBe(media);

    const body = media.nextElementSibling;
    for (const cls of ["flex", "flex-1", "flex-col", "p-5", "md:p-6"]) {
      expect(body.className, cls).toContain(cls);
    }

    const title = screen.getByRole("heading", { level: 3, name: "Power Tiller 2W" });
    const titleWrapper = title.parentElement;
    expect(titleWrapper.className).toContain("min-w-0");
    expect(titleWrapper.className).toContain("flex-1");
    const topRow = titleWrapper.parentElement;
    for (const cls of ["md:flex", "md:items-start", "md:justify-between", "md:gap-8"]) {
      expect(topRow.className, cls).toContain(cls);
    }
    const priceBlock = titleWrapper.nextElementSibling;
    expect(priceBlock.className).toContain("md:shrink-0");
    expect(priceBlock.className).toContain("md:text-right");
    const priceRow = screen.getByText("Tk 14,000").parentElement;
    expect(priceRow.parentElement).toBe(priceBlock);
    expect(priceRow.className).toContain("flex-wrap");
    expect(priceRow.className).toContain("items-baseline");

    const footer = screen.getByText("Savar, Dhaka").closest(".border-t");
    for (const cls of ["md:flex", "md:items-end", "md:justify-between", "md:gap-6"]) {
      expect(footer.className, cls).toContain(cls);
    }
    const action = screen.getByTestId("contact-seller").parentElement;
    for (const cls of ["mt-4", "md:mt-0", "md:w-48", "md:shrink-0"]) {
      expect(action.className, cls).toContain(cls);
    }
    expect(action.className).not.toContain("md:w-auto");
    expect(action.parentElement).toBe(footer);
  });

  it("layout='list' lets the owner's Edit / Delete wrapper size to its content instead of md:w-48", () => {
    renderCard({ is_owner: true }, { layout: "list" });
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Delete" })).toBeTruthy();
    const action = screen.getByTestId("owner-actions").parentElement;
    expect(action.className).toContain("md:mt-0");
    expect(action.className).toContain("md:shrink-0");
    expect(action.className).toContain("md:w-auto");
    expect(action.className).not.toContain("md:w-48");
  });
});

describe("EquipmentCardSkeleton (FE-8.3 grid, FE-8.5 list)", () => {
  function renderSkeleton(props = {}) {
    return render(<EquipmentCardSkeleton {...props} />).container.firstElementChild;
  }

  it("mirrors the grid card shell with pulsing media and body bars", () => {
    const root = renderSkeleton();
    expect(root.getAttribute("aria-hidden")).toBe("true");
    for (const cls of ["overflow-hidden", "rounded-2xl", "border", "border-gray-300", "bg-surface", "shadow-card"]) {
      expect(root.className, cls).toContain(cls);
    }
    expect(root.className).not.toContain("md:flex-row");
    expect(root.className).not.toContain("flex");

    const media = root.firstElementChild;
    for (const cls of ["aspect-[4/3]", "rounded-t-2xl", "bg-gray-200/60", "animate-pulse", "motion-reduce:animate-none"]) {
      expect(media.className, cls).toContain(cls);
    }
    expect(media.className).not.toContain("md:w-64");

    const body = media.nextElementSibling;
    expect(body.className).toContain("flex");
    expect(body.className).toContain("flex-col");
    expect(body.className).toContain("p-5");
    expect(body.className).not.toContain("md:p-6");

    const bars = root.querySelectorAll('[class*="bg-gray-200/70"]');
    expect(bars.length).toBeGreaterThanOrEqual(6);
    for (const bar of bars) {
      expect(bar.className).toContain("animate-pulse");
      expect(bar.className).toContain("rounded-lg");
      expect(bar.className).toContain("motion-reduce:animate-none");
    }
    expect(root.querySelector(".border-t")).toBeTruthy();
    expect(root.querySelector('[class*="md:w-48"]')).toBeNull();
  });

  it("layout='list' shows the horizontal row skeleton from md up", () => {
    const root = renderSkeleton({ layout: "list" });
    for (const cls of ["flex", "flex-col", "md:flex-row", "rounded-2xl", "border-gray-300", "bg-surface", "shadow-card", "overflow-hidden"]) {
      expect(root.className, cls).toContain(cls);
    }

    const media = root.firstElementChild;
    for (const cls of [
      "aspect-[4/3]",
      "animate-pulse",
      "motion-reduce:animate-none",
      "md:aspect-auto",
      "md:w-64",
      "md:shrink-0",
      "md:self-stretch",
      "md:rounded-l-2xl",
      "md:rounded-tr-none",
      "lg:w-80",
    ]) {
      expect(media.className, cls).toContain(cls);
    }

    const body = media.nextElementSibling;
    for (const cls of ["flex-1", "flex-col", "p-5", "md:p-6"]) {
      expect(body.className, cls).toContain(cls);
    }

    const footer = root.querySelector(".border-t");
    for (const cls of ["md:flex", "md:items-end", "md:justify-between", "md:gap-6"]) {
      expect(footer.className, cls).toContain(cls);
    }
    const buttonBar = root.querySelector('[class*="md:w-48"]');
    expect(buttonBar).toBeTruthy();
    for (const cls of ["md:mt-0", "md:w-48", "md:shrink-0", "h-10", "animate-pulse"]) {
      expect(buttonBar.className, cls).toContain(cls);
    }
  });
});
