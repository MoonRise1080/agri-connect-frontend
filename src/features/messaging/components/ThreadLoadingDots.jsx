/**
 * Three-dot loader inside the message thread (decision SP7): shown above the oldest messages
 * while the next 10 load, and below the newest ones after a jump. Similar to the typing bubble's
 * dots but different on purpose - green dots of different sizes rising and fading in a staggered
 * wave (`.thread-loading-dot` in src/index.css) - so nobody mistakes it for the other person
 * typing. `label` is announced by screen readers; there is no visible text.
 */
export default function ThreadLoadingDots({ label }) {
  return (
    <span role="status" aria-label={label} className="inline-flex items-center justify-center">
      <span className="flex h-6 items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((dot) => (
          <span key={dot} className="thread-loading-dot block rounded-full bg-green-600" />
        ))}
      </span>
    </span>
  );
}
