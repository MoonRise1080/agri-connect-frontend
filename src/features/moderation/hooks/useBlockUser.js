import { useCallback, useEffect, useState } from "react";
import { blockUser, getBlockStatus, unblockUser } from "../api";

/**
 * Whether I blocked `userId` (FE-5.5; `GET /api/users/{id}/block`). Pass `enabled: false` for
 * guests, your own content or an unknown user: nothing is requested and `blockedByMe` stays false.
 * `block()` / `unblock()` call the moderation API and flip the state from its answer; they reject
 * with the API error when the request fails. The API never tells me whether they blocked me.
 */
export default function useBlockUser(userId, { enabled = true } = {}) {
  const active = Boolean(enabled && userId);
  // `for` remembers which user the answer belongs to, so a new target starts as not blocked
  const [state, setState] = useState({ for: null, blocked: false });

  useEffect(() => {
    if (!active) return undefined;
    let alive = true;
    getBlockStatus(userId)
      .then((value) => {
        if (alive) setState({ for: userId, blocked: Boolean(value) });
      })
      .catch(() => {
        // Couldn't check: show the unblocked state; the server's contact flags still guard actions.
        if (alive) setState({ for: userId, blocked: false });
      });
    return () => {
      alive = false;
    };
  }, [userId, active]);

  const blockedByMe = active && state.for === userId ? state.blocked : false;

  const block = useCallback(async () => {
    if (!userId) return false;
    const value = await blockUser(userId);
    setState({ for: userId, blocked: Boolean(value) });
    return Boolean(value);
  }, [userId]);

  const unblock = useCallback(async () => {
    if (!userId) return false;
    const value = await unblockUser(userId);
    setState({ for: userId, blocked: Boolean(value) });
    return Boolean(value);
  }, [userId]);

  return { blockedByMe, block, unblock };
}
