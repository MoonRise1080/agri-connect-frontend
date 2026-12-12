/** Only allow in-app paths as redirect targets */
export function safeRedirect(value) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}
