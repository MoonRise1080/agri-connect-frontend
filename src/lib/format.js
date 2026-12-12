/** "like new" -> "Like New" */
export function toTitleCase(value = "") {
  return value.replace(/\b\w/g, (char) => char.toUpperCase());
}
