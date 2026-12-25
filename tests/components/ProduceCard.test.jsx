import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import ProduceCard from "@/features/produce/components/ProduceCard";
import ProduceCardSkeleton from "@/features/produce/components/ProduceCardSkeleton";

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
vi.mock("@/features/produce/components/ListProduceDialog", () => ({
  default: () => null,
  ListProduceDialog: () => null,
}));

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
  description: "Red and ripe, picked this morning from the farm.",
  category: "vegetables",
  price: "200.00",
  unit: "kg",
  available_units_left: 97,
  location: "Savar, Dhaka",
  // Local noon as ISO: always formats to 3 Nov 2026 in the test runner's timezone.
  harvest_date: new Date(2026, 10, 3, 12).toISOString(),
  image_urls: ["https://res.cloudinary.com/demo/image/upload/v1/tomatoes.jpg"],
  seller,
  is_owner: false,
  isOrganic: false,
  contact: { can_chat: true, phone_available: true },
};

function renderCard(overrides = {}, cardProps = {}) {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<ProduceCard produce={{ ...produce, ...overrides }} {...cardProps} />} />
          <Route path="/produce/:id" element={<div>Produce details page</div>} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

describe("FE-7.4 ProduceCard (grid)", () => {
  it("is a plain article shell with the market-board classes and focus styles", () => {
    renderCard();
    const card = screen.getByRole("link", { name: "Fresh Tomatoes" });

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

  it("shows the category tint chip with a currentColor dot over the photo", () => {
    renderCard();
    const pill = screen.getByText("Vegetables");

    expect(pill.className).toContain("inline-flex");
    expect(pill.className).toContain("items-center");
    expect(pill.className).toContain("gap-1.5");
    expect(pill.className).toContain("rounded-full");
    expect(pill.className).toContain("px-2.5");
    expect(pill.className).toContain("text-[11px]");
    expect(pill.className).toContain("font-semibold");
    expect(pill.className).toContain("ring-1");
    expect(pill.className).toContain("ring-inset");
    expect(pill.className).toContain("backdrop-blur-sm");
    // Vegetables -> leaf tint from categoryTheme.js
    expect(pill.className).toContain("bg-leaf-100");
    expect(pill.className).toContain("text-leaf-700");
    expect(pill.className).toContain("ring-leaf-400/40");
    expect(pill.querySelector(".bg-current")).toBeTruthy();

    const overlay = pill.parentElement;
    expect(overlay.className).toContain("pointer-events-none");
    expect(overlay.className).toContain("absolute");
    expect(overlay.className).toContain("inset-x-3");
    expect(overlay.className).toContain("top-3");
    expect(overlay.className).toContain("flex");
    expect(overlay.className).toContain("items-start");
    expect(overlay.className).toContain("justify-between");
    expect(overlay.className).toContain("gap-2");
  });

  it("renders the title with the 2-line clamp, price without trailing zeros and per unit", () => {
    renderCard();
    const title = screen.getByRole("heading", { level: 3, name: "Fresh Tomatoes" });
    expect(title.className).toContain("line-clamp-2");
    expect(title.className).toContain("min-h-[2.6em]");
    expect(title.className).toContain("font-display");
    expect(title.className).toContain("text-[19px]");
    expect(title.className).toContain("font-semibold");
    expect(title.className).toContain("text-gray-900");

    const price = screen.getByText("Tk 200");
    expect(price.className).toContain("font-display");
    expect(price.className).toContain("text-[26px]");
    expect(price.className).toContain("font-bold");
    expect(price.className).toContain("tabular-nums");
    expect(price.className).toContain("text-gray-900");

    const unit = screen.getByText("per kg");
    expect(unit.className).toContain("font-prose");
    expect(unit.className).toContain("text-sm");
    expect(unit.className).toContain("text-gray-600");

    const description = screen.getByText(produce.description);
    expect(description.className).toContain("line-clamp-2");
    expect(description.className).toContain("min-h-12");
    expect(description.className).toContain("text-sm");
    expect(description.className).toContain("leading-6");
    expect(description.className).toContain("text-gray-600");
  });

  it("shows location, availability with unit and the harvested date in the hairline footer", () => {
    const { container } = renderCard();

    const location = screen.getByText("Savar, Dhaka");
    expect(location.className).toContain("truncate");
    expect(location.parentElement.className).toContain("text-[13px]");
    expect(location.parentElement.className).toContain("font-medium");
    expect(location.parentElement.className).toContain("text-gray-700");

    const count = screen.getByText("97");
    expect(count.className).toContain("font-semibold");
    expect(count.className).toContain("tabular-nums");
    expect(count.className).toContain("text-gray-800");
    expect(count.parentElement.textContent).toBe("97 kg available");

    expect(screen.getByText("Harvested 3 Nov 2026")).toBeTruthy();
    expect(container.querySelector(".lucide-map-pin")).toBeTruthy();
    expect(container.querySelector(".lucide-package")).toBeTruthy();
    expect(container.querySelector(".lucide-calendar")).toBeTruthy();

    const footerInner = count.closest(".border-t");
    expect(footerInner.className).toContain("border-gray-200");
    expect(footerInner.className).toContain("pt-3.5");
  });

  it("shows the Organic pill with a Leaf icon only when isOrganic", () => {
    const { unmount, container } = renderCard();
    expect(screen.queryByText("Organic")).toBeNull();
    expect(container.querySelector(".lucide-leaf")).toBeNull();
    unmount();

    renderCard({ isOrganic: true });
    const organic = screen.getByText("Organic");
    expect(organic.className).toContain("rounded-full");
    expect(organic.className).toContain("bg-green-600/95");
    expect(organic.className).toContain("text-white");
    expect(organic.className).toContain("text-[11px]");
    expect(organic.className).toContain("font-semibold");
    expect(organic.querySelector(".lucide-leaf")).toBeTruthy();
  });

  it("shows a photo through cardPhotoProps with the hover zoom", () => {
    const { container } = renderCard();
    const img = screen.getByRole("img", { name: "Fresh Tomatoes" });

    expect(img.tagName).toBe("IMG");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("src")).toContain("c_limit,w_800,f_auto,q_auto");
    expect(img.getAttribute("srcset")).toContain("400w");
    expect(img.className).toContain("h-full");
    expect(img.className).toContain("w-full");
    expect(img.className).toContain("object-cover");
    expect(img.className).toContain("group-hover:scale-[1.03]");
    expect(img.className).toContain("motion-reduce:group-hover:scale-100");
    expect(container.querySelector(".lucide-sprout")).toBeNull();
  });

  it("shows a centered Sprout placeholder instead of a broken image when there are no photos", () => {
    const { unmount, container } = renderCard({ image_urls: [] });
    expect(container.querySelector("img")).toBeNull();
    const placeholder = screen.getByRole("img", { name: "No photo" });
    expect(placeholder.className).toContain("bg-leaf-100");
    expect(placeholder.className).toContain("text-leaf-700");
    expect(placeholder.querySelector(".lucide-sprout")).toBeTruthy();
    unmount();

    const second = renderCard({ image_urls: undefined });
    expect(second.container.querySelector("img")).toBeNull();
    expect(second.container.querySelector(".lucide-sprout")).toBeTruthy();
  });

  it("opens the details page on Enter and Space", () => {
    const first = renderCard();
    const card = screen.getByRole("link", { name: "Fresh Tomatoes" });
    fireEvent.keyDown(card, { key: "Enter" });
    expect(screen.getByText("Produce details page")).toBeTruthy();
    first.unmount();

    renderCard();
    fireEvent.keyDown(screen.getByRole("link", { name: "Fresh Tomatoes" }), { key: " " });
    expect(screen.getByText("Produce details page")).toBeTruthy();
  });

  it("opens the details page on click", () => {
    renderCard();
    fireEvent.click(screen.getByRole("link", { name: "Fresh Tomatoes" }));
    expect(screen.getByText("Produce details page")).toBeTruthy();
  });

  it("shows the marketCard ContactSellerButton for buyers", () => {
    renderCard();
    const contact = screen.getByTestId("contact-seller");
    expect(contact.dataset.variant).toBe("marketCard");
    expect(contact.dataset.listingType).toBe("produce");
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

  it("grid layout is the default and adds none of the list-mode md: classes", () => {
    renderCard();
    const card = screen.getByRole("link", { name: "Fresh Tomatoes" });

    expect(card.className).not.toContain("md:flex-row");
    for (const cls of [
      "md:aspect-auto",
      "md:w-64",
      "lg:w-80",
      "md:rounded-l-2xl",
      "md:rounded-tr-none",
      "md:p-6",
      "md:w-48",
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

  it("layout='list' makes the card horizontal from md up with split title/price and a capped action", () => {
    renderCard({}, { layout: "list" });
    const card = screen.getByRole("link", { name: "Fresh Tomatoes" });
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
    const img = screen.getByRole("img", { name: "Fresh Tomatoes" });
    expect(img.className).toContain("h-full");
    expect(img.className).toContain("w-full");
    expect(img.className).toContain("object-cover");
    expect(img.className).toContain("group-hover:scale-[1.03]");
    // Tags stay over the media.
    const overlay = screen.getByText("Vegetables").parentElement;
    expect(overlay.parentElement).toBe(media);

    const body = media.nextElementSibling;
    for (const cls of ["flex", "flex-1", "flex-col", "p-5", "md:p-6"]) {
      expect(body.className, cls).toContain(cls);
    }

    const title = screen.getByRole("heading", { level: 3, name: "Fresh Tomatoes" });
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
    const priceRow = screen.getByText("Tk 200").parentElement;
    expect(priceRow.parentElement).toBe(priceBlock);
    expect(priceRow.className).toContain("flex-wrap");
    expect(priceRow.className).toContain("items-baseline");

    const count = screen.getByText("97");
    const footer = count.closest(".border-t");
    for (const cls of ["md:flex", "md:items-end", "md:justify-between", "md:gap-6"]) {
      expect(footer.className, cls).toContain(cls);
    }
    const action = screen.getByTestId("contact-seller").parentElement;
    for (const cls of ["mt-4", "md:mt-0", "md:w-48", "md:shrink-0"]) {
      expect(action.className, cls).toContain(cls);
    }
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

describe("FE-7.6 ProduceCardSkeleton layouts", () => {
  function renderSkeleton(props = {}) {
    return render(<ProduceCardSkeleton {...props} />).container.firstElementChild;
  }

  it("defaults to the grid skeleton without list-mode classes", () => {
    const root = renderSkeleton();
    expect(root.getAttribute("aria-hidden")).toBe("true");
    for (const cls of ["overflow-hidden", "rounded-2xl", "border", "border-gray-300", "bg-surface", "shadow-card"]) {
      expect(root.className, cls).toContain(cls);
    }
    expect(root.className).not.toContain("md:flex-row");
    expect(root.className).not.toContain("flex");

    const media = root.firstElementChild;
    for (const cls of ["aspect-[4/3]", "bg-gray-200/60", "animate-pulse", "motion-reduce:animate-none"]) {
      expect(media.className, cls).toContain(cls);
    }
    expect(media.className).not.toContain("md:w-64");
    const body = media.nextElementSibling;
    expect(body.className).toContain("p-5");
    expect(body.className).not.toContain("md:p-6");
    expect(root.querySelector('[class*="md:w-48"]')).toBeNull();
    expect(root.querySelector('[class*="md:flex"]')).toBeNull();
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
