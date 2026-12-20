/**
 * The typing animation in the message thread (FE-4.5): it is laid out like one of the other
 * person's normal text messages — the same left-aligned row (px-3 py-0.5, max width 80% / 65%),
 * bubble padding/rounding (rounded-2xl / rounded-bl-md, px-3 py-2) and text line box (h-6) — but
 * keeps the previous green bubble colour scheme (bg-green-600, white dots) with three dots
 * hopping from left to right instead of text (the `.typing-dot` animation in src/index.css).
 * MessageThread renders it after the last message while the other person is typing; the header
 * shows "typing…" below their name at the same time. `label` is announced by screen readers;
 * there is no visible text.
 */
export default function TypingBubble({ label }) {
  return (
    <div className="flex items-center gap-1 px-3 py-0.5">
      <div className="flex min-w-0 max-w-[80%] flex-col items-start md:max-w-[65%]">
        <div
          role="status"
          aria-label={label}
          className="min-w-0 max-w-full space-y-1.5 rounded-2xl rounded-bl-md bg-green-600 px-3 py-2 text-white"
        >
          <span className="flex h-6 items-center gap-1" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <span key={dot} className="typing-dot block h-2 w-2 rounded-full bg-white" />
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}
