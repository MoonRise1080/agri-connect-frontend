import Echo from "laravel-echo";
import Pusher from "pusher-js";
import apiClient from "./apiClient";
import { getToken } from "./session";

/**
 * Laravel Echo / Pusher set-up for chat real-time (FE-4.2; contract: backend
 * docs/notes/messaging-api.md, "Real-time").
 *
 * - Public Pusher settings come from Vite env (`VITE_PUSHER_APP_KEY`, `VITE_PUSHER_APP_CLUSTER`).
 *   Without them no connection is made and the hooks stay on polling.
 * - Private channels are authorised by POST /api/broadcasting/auth through apiClient, which adds
 *   the login token from session.js as the Authorization header. The token only ever goes to our
 *   API host; pusher-js gets public settings and channel signatures, never the token.
 * - One Echo client per login token; AuthProvider calls disconnectEcho() on login/logout, and a
 *   changed token replaces the old connection on the next getEcho().
 * - Events use the backend's broadcastAs() names (MessageSent, …), so Echo's App.Events
 *   namespace is turned off.
 */

let echo = null;
let echoToken = null;
let stopConnectionListener = null;
let connectionState = "unconfigured";
const listeners = new Set();

/** Public Pusher settings from env, or null when not configured / incomplete. */
export function getEchoConfig(env = import.meta.env) {
  const key = String(env.VITE_PUSHER_APP_KEY ?? "").trim();
  const cluster = String(env.VITE_PUSHER_APP_CLUSTER ?? "").trim();
  return key && cluster ? { key, cluster } : null;
}

/**
 * pusher-js channel authorisation handler: posts Pusher's `socket_id` and `channel_name` to our
 * API and hands `{ auth }` back to Pusher. `post` is injectable for tests.
 */
export function createChannelAuthorization(post = (body) => apiClient.post("/broadcasting/auth", body)) {
  return (params, callback) => {
    Promise.resolve()
      .then(() => post({ socket_id: params.socketId, channel_name: params.channelName }))
      .then((response) => {
        const auth = response?.data?.auth;
        if (typeof auth !== "string" || auth === "") {
          throw new Error("The broadcasting auth response has no auth signature.");
        }
        callback(null, { auth });
      })
      .catch((error) => {
        callback(error instanceof Error ? error : new Error(String(error)), null);
      });
  };
}

function setConnectionState(next) {
  if (connectionState === next) return;
  connectionState = next;
  listeners.forEach((listener) => listener());
}

/** "unconfigured" | "disconnected" | "connecting" | "connected" | "failed" (Echo's statuses). */
export function getEchoConnectionState() {
  return connectionState;
}

/** Listen for connection changes; returns an unsubscribe function. */
export function subscribeEchoConnection(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function releaseEcho() {
  if (typeof stopConnectionListener === "function") {
    try {
      stopConnectionListener();
    } catch {
      // already gone
    }
  }
  stopConnectionListener = null;
  if (echo) {
    try {
      echo.disconnect();
    } catch {
      // already disconnected
    }
  }
  echo = null;
  echoToken = null;
}

/** The Echo client for the current login, or null when Pusher is not configured / nobody is logged in. */
export function getEcho() {
  const config = getEchoConfig();
  if (!config) {
    releaseEcho();
    setConnectionState("unconfigured");
    return null;
  }

  const token = getToken();
  if (!token) {
    disconnectEcho();
    return null;
  }

  if (echo && echoToken === token) return echo;

  // A new login (or a changed token) never reuses the previous user's connection.
  releaseEcho();
  echoToken = token;

  const pusher = new Pusher(config.key, {
    cluster: config.cluster,
    forceTLS: true,
    disableStats: true,
    channelAuthorization: { customHandler: createChannelAuthorization() },
  });
  echo = new Echo({ broadcaster: "pusher", client: pusher, namespace: false });
  if (typeof echo.connector?.onConnectionChange === "function") {
    stopConnectionListener = echo.connector.onConnectionChange((status) => setConnectionState(status));
  }
  setConnectionState(typeof echo.connectionStatus === "function" ? echo.connectionStatus() : "connecting");
  return echo;
}

/** Close the connection (login/logout or a cleared token); the next getEcho() builds a fresh client. */
export function disconnectEcho() {
  releaseEcho();
  setConnectionState(getEchoConfig() ? "disconnected" : "unconfigured");
}
