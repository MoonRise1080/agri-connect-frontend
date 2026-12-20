import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "@/lib/apiClient";
import {
  createChannelAuthorization,
  disconnectEcho,
  getEcho,
  getEchoConfig,
  getEchoConnectionState,
  subscribeEchoConnection,
} from "@/lib/echo";
import { clearSession, setToken } from "@/lib/session";
import { instances, resetPusher } from "../fakePusher";

vi.mock("pusher-js", () => import("../fakePusher.js"));

describe("FE-4.2 echo.js", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_PUSHER_APP_KEY", "test-key");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "ap2");
    setToken("jwt-token-1");
    resetPusher();
  });

  afterEach(() => {
    disconnectEcho();
    resetPusher();
    vi.unstubAllEnvs();
  });

  it("reads the public Pusher key and cluster, or stays unconfigured when either is missing", () => {
    expect(getEchoConfig({})).toBeNull();
    expect(getEchoConfig({ VITE_PUSHER_APP_KEY: "", VITE_PUSHER_APP_CLUSTER: "ap2" })).toBeNull();
    expect(getEchoConfig({ VITE_PUSHER_APP_KEY: "key", VITE_PUSHER_APP_CLUSTER: "  " })).toBeNull();
    expect(
      getEchoConfig({ VITE_PUSHER_APP_KEY: " key ", VITE_PUSHER_APP_CLUSTER: " ap2 " }),
    ).toEqual({ key: "key", cluster: "ap2" });
  });

  it("authorises a channel by posting socket_id and channel_name to our API and returns { auth }", async () => {
    const post = vi.fn().mockResolvedValue({ data: { auth: "test-key:signature" } });
    const authorize = createChannelAuthorization(post);

    const result = await new Promise((resolve) => {
      authorize(
        { socketId: "1234.5678", channelName: "private-conversation.5" },
        (error, data) => resolve({ error, data }),
      );
    });

    expect(post).toHaveBeenCalledWith({
      socket_id: "1234.5678",
      channel_name: "private-conversation.5",
    });
    expect(result).toEqual({ error: null, data: { auth: "test-key:signature" } });
  });

  it("passes errors and a missing signature to the Pusher callback instead of throwing", async () => {
    const failure = new Error("Request failed with status code 403");
    const failing = createChannelAuthorization(vi.fn().mockRejectedValue(failure));
    const first = await new Promise((resolve) => {
      failing({ socketId: "1.1", channelName: "private-user.1" }, (error, data) => resolve({ error, data }));
    });
    expect(first.error).toBe(failure);
    expect(first.data).toBeNull();

    const empty = createChannelAuthorization(vi.fn().mockResolvedValue({ data: {} }));
    const second = await new Promise((resolve) => {
      empty({ socketId: "1.1", channelName: "private-user.1" }, (error, data) => resolve({ error, data }));
    });
    expect(second.error).toBeInstanceOf(Error);
    expect(second.data).toBeNull();
  });

  it("creates one Echo client per login using only public Pusher options and our API for authorisation", async () => {
    const echo = getEcho();

    expect(echo).not.toBeNull();
    expect(instances).toHaveLength(1);
    const pusher = instances[0];
    expect(pusher.key).toBe("test-key");
    expect(pusher.options).toMatchObject({ cluster: "ap2", forceTLS: true, disableStats: true });
    expect(typeof pusher.options.channelAuthorization.customHandler).toBe("function");

    // The login token stays in apiClient's Authorization header; it is never part of the
    // Pusher client configuration (so it can't reach Pusher's host).
    const pusherSettings = JSON.stringify({
      key: pusher.key,
      cluster: pusher.options.cluster,
      forceTLS: pusher.options.forceTLS,
      disableStats: pusher.options.disableStats,
    });
    expect(pusherSettings).not.toContain("jwt-token-1");
    expect(pusherSettings.toLowerCase()).not.toContain("authorization");

    // The backend broadcasts with broadcastAs() names, without a PHP namespace.
    expect(echo.options.namespace).toBe(false);

    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { auth: "test-key:sig" } });
    const authorised = await new Promise((resolve) => {
      pusher.options.channelAuthorization.customHandler(
        { socketId: "1234.5678", channelName: "private-user.1" },
        (error, data) => resolve({ error, data }),
      );
    });
    expect(post).toHaveBeenCalledWith("/broadcasting/auth", {
      socket_id: "1234.5678",
      channel_name: "private-user.1",
    });
    expect(authorised).toEqual({ error: null, data: { auth: "test-key:sig" } });

    expect(getEcho()).toBe(echo);
    expect(instances).toHaveLength(1);
  });

  it("does not create Echo without a login token or without Pusher configuration", () => {
    clearSession();
    expect(getEcho()).toBeNull();
    expect(getEchoConnectionState()).toBe("disconnected");
    expect(instances).toHaveLength(0);

    setToken("jwt-token-1");
    vi.stubEnv("VITE_PUSHER_APP_KEY", "");
    expect(getEcho()).toBeNull();
    expect(getEchoConnectionState()).toBe("unconfigured");
    expect(instances).toHaveLength(0);
  });

  it("reconnects with a fresh client after logout and after the login token changes", () => {
    const first = getEcho();
    const firstPusher = instances[0];

    disconnectEcho();
    expect(firstPusher.disconnected).toBe(true);
    expect(getEchoConnectionState()).toBe("disconnected");
    clearSession();
    expect(getEcho()).toBeNull();

    setToken("jwt-token-2");
    const second = getEcho();
    expect(second).not.toBe(first);
    expect(instances).toHaveLength(2);

    setToken("jwt-token-3");
    const third = getEcho();
    expect(third).not.toBe(second);
    expect(instances[1].disconnected).toBe(true);
    expect(instances).toHaveLength(3);
  });

  it("tracks the connection state for the hooks (connected only while Pusher is up)", () => {
    const seen = [];
    const unsubscribe = subscribeEchoConnection(() => seen.push(getEchoConnectionState()));

    getEcho();
    const pusher = instances[0];
    expect(getEchoConnectionState()).not.toBe("connected");

    pusher.setState("connected");
    expect(getEchoConnectionState()).toBe("connected");
    expect(seen.at(-1)).toBe("connected");

    pusher.setState("unavailable");
    expect(getEchoConnectionState()).not.toBe("connected");

    const before = seen.length;
    unsubscribe();
    pusher.setState("connected");
    expect(seen).toHaveLength(before);
  });
});
