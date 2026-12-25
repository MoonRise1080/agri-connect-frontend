import { useCallback, useEffect, useState } from "react";
import { Ban } from "lucide-react";
import { AVATAR } from "@/constants/profile";
import { BLOCKED_USERS_PAGE_SIZE } from "@/constants/moderation";
import { formatLongDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";
import { getBlockedUsers, unblockUser } from "../api";

/**
 * "Blocked users" card on /profile (FE-5.5; `GET /api/blocks`, paginated). Rows show the public
 * user info (avatar, name, district), when I blocked them and an Unblock button. "Show more"
 * appends the next page; when the list is empty it shows the empty state.
 */
export default function BlockedUsersSection() {
  const { t, lang } = useI18n();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const loadFirst = useCallback(async () => {
    setStatus("loading");
    setError("");
    try {
      const result = await getBlockedUsers({ page: 1, perPage: BLOCKED_USERS_PAGE_SIZE });
      setItems(result.data ?? []);
      setPage(result.pagination?.current_page ?? 1);
      setLastPage(result.pagination?.last_page ?? 1);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    loadFirst();
  }, [loadFirst]);

  const loadMore = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const next = page + 1;
      const result = await getBlockedUsers({ page: next, perPage: BLOCKED_USERS_PAGE_SIZE });
      setItems((prev) => [...prev, ...(result.data ?? [])]);
      setPage(result.pagination?.current_page ?? next);
      setLastPage(result.pagination?.last_page ?? lastPage);
    } catch (err) {
      setError(getErrorMessage(err, t("moderation.blockedUsersLoadError")));
    } finally {
      setLoadingMore(false);
    }
  };

  const unblock = async (id) => {
    setBusyId(id);
    setError("");
    try {
      await unblockUser(id);
      setItems((prev) => prev.filter((person) => person.id !== id));
    } catch (err) {
      setError(getErrorMessage(err, t("moderation.unblockFailed")));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      aria-labelledby="blocked-users-title"
      className="rounded-xl border border-gray-300 bg-surface p-6 shadow-md sm:p-8"
    >
      <h2 id="blocked-users-title" className="flex items-center gap-2 text-base font-semibold text-gray-900">
        <Ban className="h-4 w-4 text-gray-500" aria-hidden="true" />
        {t("moderation.blockedUsersTitle")}
      </h2>

      {status === "loading" && (
        <p role="status" className="mt-4 text-sm text-gray-600">
          {t("moderation.loading")}
        </p>
      )}

      {status === "error" && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-red-700">
            {t("moderation.blockedUsersLoadError")}
          </p>
          <button
            type="button"
            onClick={loadFirst}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            {t("moderation.retry")}
          </button>
        </div>
      )}

      {status === "ready" && (
        <>
          {items.length === 0 && page >= lastPage ? (
            <p className="mt-4 text-sm text-gray-600">{t("moderation.blockedUsersEmpty")}</p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-200">
              {items.map((person) => (
                <li key={person.id} className="flex flex-wrap items-center gap-3 py-3">
                  <img
                    src={person.avatar_url || AVATAR.fallback}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-full border border-gray-200 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-gray-900">{person.name}</p>
                    {person.district && <p className="text-sm text-gray-600">{person.district}</p>}
                    {person.blocked_at && (
                      <p className="text-xs text-gray-500">
                        {t("moderation.blockedOn").replace("{date}", formatLongDate(person.blocked_at, lang))}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => unblock(person.id)}
                    disabled={busyId === person.id}
                    className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-60"
                  >
                    {t("moderation.unblock")}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {error && (
            <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          {page < lastPage && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-60"
              >
                {t("moderation.showMore")}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
