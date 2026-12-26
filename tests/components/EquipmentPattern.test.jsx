import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import EquipmentPattern from "@/features/equipment/components/EquipmentPattern";

function renderPattern() {
  const { container, unmount } = render(<EquipmentPattern />);
  return { svg: container.querySelector("svg"), unmount };
}

const tileIcons = (svg) => [...svg.querySelectorAll("pattern#equipment-market-pattern svg")];
const ICON_NAMES = ["tractor", "truck", "shovel"];
const iconName = (icon) => ICON_NAMES.find((name) => icon.getAttribute("class")?.includes(`lucide-${name}`));

describe("EquipmentPattern (equipment market background pattern, FE-8.2)", () => {
  it("is decorative, behind the content, in green-600 at 75% opacity with the brighter dark-mode green", () => {
    const { svg } = renderPattern();
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("focusable")).toBe("false");
    const classes = svg.getAttribute("class");
    for (const cls of [
      "pointer-events-none",
      "absolute",
      "inset-0",
      "-z-10",
      "h-full",
      "w-full",
      "text-green-600",
      "opacity-75",
      "dark:text-green-700",
    ]) {
      expect(classes, cls).toContain(cls);
    }
    // Visible in dark mode too (never hidden with dark:hidden).
    expect(classes.split(/\s+/)).not.toContain("dark:hidden");
  });

  it("repeats one SVG pattern tile over the whole page", () => {
    const { svg } = renderPattern();
    const pattern = svg.querySelector("pattern#equipment-market-pattern");
    expect(pattern).toBeTruthy();
    expect(pattern.getAttribute("width")).toBe("520");
    expect(pattern.getAttribute("height")).toBe("400");
    expect(pattern.getAttribute("patternUnits")).toBe("userSpaceOnUse");
    expect(svg.querySelector("rect").getAttribute("fill")).toBe("url(#equipment-market-pattern)");
  });

  it("shows eight line-art icons cycling Tractor, Truck and Shovel", () => {
    const { svg } = renderPattern();
    const icons = tileIcons(svg);
    expect(icons).toHaveLength(8);
    const names = icons.map(iconName);
    // Every spot is one of the three icons, cycling Tractor -> Truck -> Shovel.
    expect(names).toEqual(["tractor", "truck", "shovel", "tractor", "truck", "shovel", "tractor", "truck"]);
    // Line art: outline only, using the layer's green currentColor.
    for (const icon of icons) {
      expect(icon.getAttribute("fill")).toBe("none");
      expect(icon.getAttribute("stroke")).toBe("currentColor");
    }
  });

  it("places the icons small, sparse and inside the tile at random positions and rotations", () => {
    const { svg } = renderPattern();
    const icons = tileIcons(svg);
    const spots = icons.map((icon) => {
      const match = /^rotate\((-?\d+) (-?\d+) (-?\d+)\)$/.exec(icon.getAttribute("transform") ?? "");
      expect(match, icon.getAttribute("class")).toBeTruthy();
      return {
        icon,
        rotate: Number(match[1]),
        cx: Number(match[2]),
        cy: Number(match[3]),
        size: Number(icon.getAttribute("width")),
      };
    });

    for (const spot of spots) {
      // Small: 18–26 px.
      expect(spot.size).toBeGreaterThanOrEqual(18);
      expect(spot.size).toBeLessThanOrEqual(26);
      expect(Number(spot.icon.getAttribute("height"))).toBe(spot.size);
      // Centred on the rotation point and kept EDGE (30 px) inside the tile so rotation never clips.
      expect(Number(spot.icon.getAttribute("x"))).toBe(spot.cx - spot.size / 2);
      expect(Number(spot.icon.getAttribute("y"))).toBe(spot.cy - spot.size / 2);
      expect(spot.cx).toBeGreaterThanOrEqual(30);
      expect(spot.cx).toBeLessThanOrEqual(520 - 30);
      expect(spot.cy).toBeGreaterThanOrEqual(30);
      expect(spot.cy).toBeLessThanOrEqual(400 - 30);
      // Rotated a little, never beyond ±42°.
      expect(Math.abs(spot.rotate)).toBeLessThanOrEqual(42);
    }

    // Sparse: no two icon centres are closer than 76 px (the minimum gap), and
    // positions/rotations are genuinely varied, not on a grid or a single angle.
    for (let i = 0; i < spots.length; i += 1) {
      for (let j = i + 1; j < spots.length; j += 1) {
        expect(Math.hypot(spots[i].cx - spots[j].cx, spots[i].cy - spots[j].cy)).toBeGreaterThanOrEqual(76);
      }
    }
    expect(new Set(spots.map((spot) => spot.cx)).size).toBeGreaterThan(4);
    expect(new Set(spots.map((spot) => spot.rotate)).size).toBeGreaterThan(4);
    expect(spots.some((spot) => Math.abs(spot.rotate) >= 20)).toBe(true);
  });

  it("keeps the random layout stable between renders (seeded)", () => {
    const layout = (svg) =>
      tileIcons(svg).map(
        (icon) => `${icon.getAttribute("class")}|${icon.getAttribute("transform")}|${icon.getAttribute("x")},${icon.getAttribute("y")}`
      );
    const first = renderPattern();
    const second = renderPattern();
    expect(layout(second.svg)).toEqual(layout(first.svg));
    first.unmount();
    second.unmount();
  });
});
