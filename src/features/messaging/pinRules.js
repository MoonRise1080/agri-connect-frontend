import { PIN_MIN_LENGTH, PIN_PATTERN } from "@/constants/messaging";

/** Errors for a new recovery PIN and its confirmation, as text keys' values ({} when fine). MQ1. */
export function checkNewPin(pin, confirm, t) {
  const errors = {};
  if (pin.length < PIN_MIN_LENGTH) errors.pin = t("messaging.pinTooShort").replace("{min}", PIN_MIN_LENGTH);
  else if (!PIN_PATTERN.test(pin)) errors.pin = t("messaging.pinDigitsOnly");
  if (!errors.pin && confirm !== pin) errors.confirm = t("messaging.pinMismatch");
  return errors;
}

/** Whether a PIN being entered to unlock is worth sending (the server counts wrong tries). */
export function isPlausiblePin(pin) {
  return pin.length >= PIN_MIN_LENGTH && PIN_PATTERN.test(pin);
}
