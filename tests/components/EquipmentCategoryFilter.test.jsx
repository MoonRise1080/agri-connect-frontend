import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import CategoryFilter from "@/features/equipment/components/CategoryFilter";
import { EQUIPMENT_CATEGORIES } from "@/constants/equipment";

// FE-8.4 (plan §3.8 / UI12, UI15): equipment category chips replacing StatusDropdown on /equipment.
function renderFilter(props = {}) {
  return render(
    <LanguageProvider>
      <CategoryFilter value="all" onChange={vi.fn()} {...props} />
    </LanguageProvider>
  );
}

const titleCase = (value) => value.charAt(0).toUpperCase() + value.slice(1);

describe("FE-8.4 Equipment CategoryFilter", () => {
  it("labels the group and shows All + every equipment category, title-cased", () => {
    renderFilter();
    const group = screen.getByRole("group", { name: "Filter by category" });
    expect(group.className).toContain("mt-3.5");
    expect(group.className).toContain("flex-wrap");
    expect(group.className).toContain("gap-2");

    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((button) => button.textContent.trim())).toEqual([
      "All",
      "Tractor",
      "Harvester",
      "Tillage",
      "Seeding",
      "Irrigation",
    ]);
    expect(buttons).toHaveLength(EQUIPMENT_CATEGORIES.length + 1);
    for (const button of buttons) {
      expect(button.getAttribute("type")).toBe("button");
      expect(button.className).toContain("rounded-full");
      expect(button.className).toContain("min-h-9");
      expect(button.className).toContain("border");
      expect(button.className).toContain("px-3.5");
      expect(button.className).toContain("py-1.5");
      expect(button.className).toContain("text-sm");
      expect(button.className).toContain("font-medium");
      expect(button.className).toContain("focus-visible:outline-green-600");
    }
  });

  it("has All active by default and gives only the category chips a currentColor dot", () => {
    renderFilter();
    const all = screen.getByRole("button", { name: "All" });
    expect(all.getAttribute("aria-pressed")).toBe("true");
    expect(all.className).toContain("border-green-600");
    expect(all.className).toContain("text-white");
    expect(all.querySelector(".bg-current")).toBeNull();

    for (const category of EQUIPMENT_CATEGORIES) {
      const chip = screen.getByRole("button", { name: titleCase(category) });
      expect(chip.getAttribute("aria-pressed")).toBe("false");
      expect(chip.className).toContain("border-gray-300");
      expect(chip.className).toContain("bg-surface");
      expect(chip.className).toContain("text-gray-700");
      expect(chip.className).toContain("hover:border-green-600/60");
      expect(chip.className).toContain("hover:text-green-700");
      const dot = chip.querySelector(".bg-current");
      expect(dot).toBeTruthy();
      expect(dot.className).toContain("h-1.5");
      expect(dot.className).toContain("w-1.5");
      expect(dot.className).toContain("opacity-70");
    }
  });

  it("clicking a category calls onChange with the category once", () => {
    const onChange = vi.fn();
    renderFilter({ onChange });

    fireEvent.click(screen.getByRole("button", { name: "Tractor" }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("tractor");
  });

  it("clicking All calls onChange with an empty string", () => {
    const onChange = vi.fn();
    renderFilter({ value: "tractor", onChange });

    fireEvent.click(screen.getByRole("button", { name: "All" }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("shows the active green pill (pointer-events-none) inside the active chip and follows value", () => {
    const onChange = vi.fn();
    renderFilter({ value: "harvester", onChange });

    const active = screen.getByRole("button", { name: "Harvester" });
    const all = screen.getByRole("button", { name: "All" });
    expect(active.getAttribute("aria-pressed")).toBe("true");
    expect(all.getAttribute("aria-pressed")).toBe("false");
    expect(active.className).toContain("border-green-600");
    expect(active.className).toContain("text-white");

    const pill = active.querySelector(".pointer-events-none");
    expect(pill).toBeTruthy();
    expect(pill.className).toContain("absolute");
    expect(pill.className).toContain("inset-0");
    expect(pill.className).toContain("rounded-full");
    expect(pill.className).toContain("bg-green-600");
    expect(pill.className).toContain("shadow-sm");
    expect(all.querySelector(".pointer-events-none")).toBeNull();
  });

  it("clicking the active chip sends nothing, another chip still sends its category", () => {
    const onChange = vi.fn();
    renderFilter({ value: "tractor", onChange });

    fireEvent.click(screen.getByRole("button", { name: "Tractor" }));
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Irrigation" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("irrigation");
  });
});
