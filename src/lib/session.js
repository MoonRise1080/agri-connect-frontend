// Where the login token is kept. Only the auth code should touch this.
const TOKEN_KEY = "token";
const LEGACY_KEYS = ["userId", "loggedIn"]; // written by older versions

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
  LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
}
