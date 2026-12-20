import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./authContext";
import { getToken, setToken, clearSession } from "@/lib/session";
import { disconnectEcho } from "@/lib/echo";
import { getProfile } from "@/features/profile/api";
import { logout as logoutRequest } from "@/features/auth/api";
import { clearMessagingData } from "@/features/messaging/crypto/store";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only "loading" while we check an existing token on startup
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  const refreshUser = useCallback(async () => {
    if (!getToken()) {
      disconnectEcho();
      setUser(null);
      return null;
    }
    try {
      const profile = await getProfile();
      setUser(profile);
      return profile;
    } catch {
      clearSession();
      disconnectEcho();
      setUser(null);
      clearMessagingData();
      return null;
    }
  }, []);

  useEffect(() => {
    if (!getToken()) {
      // No login: nothing of a previous session's chat may stay in this browser (keys, decrypted
      // messages). Covers sessions ended by an expired token too (apiClient's 401 redirect).
      disconnectEcho();
      clearMessagingData();
      return;
    }
    refreshUser().finally(() => setLoading(false));
  }, [refreshUser]);

  const login = useCallback((token, userData) => {
    // Real-time (FE-4.2): never reuse a previous login's Echo/Pusher connection.
    disconnectEcho();
    setToken(token);
    setUser(userData);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // The token may already be invalid; clear the session either way
    } finally {
      clearSession();
      disconnectEcho();
      setUser(null);
      // Chat keys and decrypted messages are deleted on logout (FE-3.2.3); the next login asks for the PIN
      await clearMessagingData();
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      // Filled in by the backend from Phase 1 (BE-1.6)
      isProfileComplete: Boolean(user?.profile_complete),
      missingFields: user?.missing_fields ?? [],
      login,
      logout,
      refreshUser,
    }),
    [user, loading, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
