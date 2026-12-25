import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "@/lib/apiClient";
import { getToken, setToken } from "@/lib/session";

const originalAdapter = apiClient.defaults.adapter;

// Backend body for a suspended account (BE-5.1, MOD4): login and every authenticated route.
const SUSPENDED = {
  success: false,
  error: "Your account has been suspended.",
  message: "Your account has been suspended.",
  code: "ACCOUNT_SUSPENDED",
};

function rejectWith(status, data) {
  apiClient.defaults.adapter = () =>
    Promise.reject({ isAxiosError: true, response: { status, data } });
}

describe("FE-5.6 apiClient: 403 ACCOUNT_SUSPENDED logs the user out", () => {
  let location;

  beforeEach(() => {
    // jsdom's location can't be assigned; stub it so we can see the navigation.
    location = { ...window.location, pathname: "/messages/7", search: "", assign: vi.fn() };
    vi.stubGlobal("location", location);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    apiClient.defaults.adapter = originalAdapter;
  });

  it("drops the stored token and redirects to the login page with the suspended notice", async () => {
    setToken("jwt-token");
    rejectWith(403, SUSPENDED);

    await expect(apiClient.get("/profile")).rejects.toMatchObject({
      response: { status: 403, data: { code: "ACCOUNT_SUSPENDED" } },
    });

    expect(getToken()).toBeNull();
    expect(location.assign).toHaveBeenCalledTimes(1);
    expect(location.assign).toHaveBeenCalledWith("/login?suspended=1");
  });

  it("redirects only once when several requests fail together", async () => {
    setToken("jwt-token");
    rejectWith(403, SUSPENDED);

    const results = await Promise.allSettled([
      apiClient.get("/conversations"),
      apiClient.get("/messages/unread-count"),
      apiClient.get("/profile"),
    ]);

    expect(results.map((result) => result.status)).toEqual(["rejected", "rejected", "rejected"]);
    expect(getToken()).toBeNull();
    expect(location.assign).toHaveBeenCalledTimes(1);
  });

  it("leaves the page alone when there is no stored token", async () => {
    rejectWith(403, SUSPENDED);

    await expect(apiClient.get("/login")).rejects.toBeTruthy();

    expect(location.assign).not.toHaveBeenCalled();
  });

  it("does not reload the page when it is already on the suspended notice", async () => {
    location.pathname = "/login";
    location.search = "?suspended=1";
    setToken("jwt-token");
    rejectWith(403, SUSPENDED);

    await expect(apiClient.get("/profile")).rejects.toBeTruthy();

    expect(getToken()).toBeNull();
    expect(location.assign).not.toHaveBeenCalled();
  });

  it("keeps the session for other 403 refusals such as the admin gate", async () => {
    setToken("jwt-token");
    rejectWith(403, { success: false, error: "This action is unauthorized.", code: "FORBIDDEN" });

    await expect(apiClient.get("/admin/reports")).rejects.toBeTruthy();

    expect(getToken()).toBe("jwt-token");
    expect(location.assign).not.toHaveBeenCalled();
  });
});
