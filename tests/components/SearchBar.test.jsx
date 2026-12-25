import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SearchBar from "@/components/SearchBar";

// FE-7.3 (plan §3.7): opt-in market variant keeps the default equipment variant untouched.
describe("FE-7.3 SearchBar", () => {
  it("default variant keeps today's markup and classes and submits the typed query", () => {
    const onSearch = vi.fn();
    const { container } = render(<SearchBar onSearch={onSearch} />);

    const form = container.querySelector("form");
    expect(form.className).toBe("basis-xl");
    const input = screen.getByPlaceholderText("Search...");
    expect(input.value).toBe("");
    expect(input.className).toBe(
      "w-full py-2 px-4 pr-10 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
    );
    // No new props leak into the default branch: the submit button stays unnamed as before.
    expect(screen.queryByRole("button", { name: "Search" })).toBeNull();

    fireEvent.change(input, { target: { value: "rice" } });
    fireEvent.click(container.querySelector('button[type="submit"]'));

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith("rice");
  });

  it("market variant renders the borderless market input with the given placeholder and aria labels", () => {
    render(
      <SearchBar
        variant="market"
        onSearch={vi.fn()}
        placeholder="Search produce…"
        label="Search produce"
        submitLabel="Find produce"
      />
    );

    const input = screen.getByRole("textbox", { name: "Search produce" });
    expect(input.getAttribute("placeholder")).toBe("Search produce…");
    expect(input.className).toBe(
      "h-11 w-full rounded-xl bg-transparent pl-4 pr-11 text-[15px] text-gray-900 placeholder:text-gray-500 focus:outline-none"
    );
    expect(input.parentElement.className).toContain("focus-within:ring-2 focus-within:ring-green-600/25");

    const button = screen.getByRole("button", { name: "Find produce" });
    expect(button.getAttribute("type")).toBe("submit");
    expect(button.className).toBe(
      "absolute right-1.5 inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-green-700 focus-visible:outline-2 focus-visible:outline-green-600"
    );
  });

  it("market variant wrapper is the flex-1 field in the market bar", () => {
    const { container } = render(
      <SearchBar variant="market" onSearch={vi.fn()} placeholder="Search produce…" label="Search produce" />
    );

    const form = container.querySelector("form");
    expect(form.className).toBe("min-w-0 flex-1");
  });

  it("market variant submits the typed query with the button and with Enter", () => {
    const onSearch = vi.fn();
    const { container } = render(
      <SearchBar
        variant="market"
        onSearch={onSearch}
        placeholder="Search produce…"
        label="Search produce"
        submitLabel="Search produce"
      />
    );

    const input = screen.getByRole("textbox", { name: "Search produce" });
    fireEvent.change(input, { target: { value: "tomato" } });
    fireEvent.click(screen.getByRole("button", { name: "Search produce" }));

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenLastCalledWith("tomato");

    fireEvent.change(input, { target: { value: "mango" } });
    fireEvent.submit(container.querySelector("form"));

    expect(onSearch).toHaveBeenCalledTimes(2);
    expect(onSearch).toHaveBeenLastCalledWith("mango");
  });

  it("market variant still has accessible names when the optional text props are omitted", () => {
    render(<SearchBar variant="market" onSearch={vi.fn()} />);

    expect(screen.getByRole("textbox", { name: "Search" }).getAttribute("placeholder")).toBe("Search...");
    expect(screen.getByRole("button", { name: "Search" }).getAttribute("type")).toBe("submit");
  });
});
