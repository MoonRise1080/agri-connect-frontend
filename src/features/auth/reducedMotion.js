/** True when the user asked the OS for less motion (animations are then skipped). */
export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
