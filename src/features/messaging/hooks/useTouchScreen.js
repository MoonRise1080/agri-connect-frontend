import { useSyncExternalStore } from "react";

const TOUCH = "(pointer: coarse)";

function subscribe(onChange) {
  const query = window.matchMedia(TOUCH);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** True on phones and tablets (touch screens): Camera is offered and Enter makes a new line there. */
export default function useTouchScreen() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(TOUCH).matches);
}
