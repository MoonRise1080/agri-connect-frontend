import { PIN_MAX_LENGTH } from "@/constants/messaging";

/**
 * A PIN field (`pin`: digits only, numeric keypad on phones) or a password field, with label,
 * hint and error. `show` reveals the value (the dialogs' "Show PIN" checkbox).
 */
export default function SecretField({
  id,
  label,
  hint,
  value,
  onChange,
  error,
  show = false,
  pin = true,
  autoFocus = false,
  autoComplete = "off",
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-800">
        {label}
      </label>
      <input
        id={id}
        type={show ? "text" : "password"}
        inputMode={pin ? "numeric" : undefined}
        pattern={pin ? "[0-9]*" : undefined}
        maxLength={pin ? PIN_MAX_LENGTH : undefined}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => onChange(pin ? event.target.value.replace(/\D/g, "") : event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        className={`mt-1 w-full rounded-md border bg-surface px-3 py-2.5 text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-green-600/30 ${
          pin ? "tracking-[0.3em] [&::-ms-reveal]:hidden" : "" // PINs have their own "Show PIN"
        } ${error ? "border-red-500" : "border-gray-400 focus:border-green-600"}`}
      />
      {hint && !error && (
        <p id={hintId} className="mt-1 text-sm text-gray-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

