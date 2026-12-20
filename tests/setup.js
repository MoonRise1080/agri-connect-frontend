import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// jsdom provides localStorage; every test starts from a clean browser.
afterEach(() => {
  cleanup();
  localStorage.clear();
});
