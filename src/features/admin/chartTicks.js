/**
 * Overview chart x-axis tick spacing (FE-9.8 fix, FE-9.2 charts).
 *
 * The 30-day charts show 5 labels on wide charts: indices 0, 8, 16, 24 and the last (29)
 * → "28 Nov, 6 Dec, 14 Dec, 22 Dec, 27 Dec". On narrow charts (< 400 px: phones and the
 * 2-column layout at 1024 px) the last two 13px labels touch, so those use 4 evenly spaced
 * ticks: indices 0, 10, 19 and 29 → "28 Nov, 8 Dec, 17 Dec, 27 Dec".
 */
export const WIDE_CHART_MIN_WIDTH = 400;

/**
 * Returns the MUI X Charts `tickLabelInterval` callback for a chart of `labelCount` points
 * drawn in `containerWidth` px. An unknown width (0 on first paint or in jsdom) keeps the
 * wide 5-tick layout so server/tests see the planned ticks and ResizeObserver adjusts after.
 */
export function xTickLabelInterval(labelCount, containerWidth) {
  const count = Math.max(1, Number(labelCount) || 0);
  if (count <= 1) return () => true;
  const width = Number(containerWidth);
  if (!Number.isFinite(width) || width <= 0 || width >= WIDE_CHART_MIN_WIDTH) {
    return (_, index) => index % 8 === 0 || index === count - 1;
  }
  const firstThird = Math.round((count - 1) / 3);
  const secondThird = Math.round(((count - 1) * 2) / 3);
  return (_, index) =>
    index === 0 || index === firstThird || index === secondThird || index === count - 1;
}
