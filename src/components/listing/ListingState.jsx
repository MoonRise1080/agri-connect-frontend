import { AlertTriangle, SearchX } from "lucide-react";
import Button from "@/components/Button";
import { useI18n } from "@/i18n/languageContext";
import { BackLink } from "./ListingDetailsLayout";

/**
 * Full-page message when a listing can't be shown (FE-2.1.5).
 * `variant`: "notFound" (the API answered 404) or "error" (anything else; `onRetry` adds a button).
 * `back`: { to, label } link to the market page.
 */
export default function ListingState({ variant = "error", back, onRetry }) {
  const { t } = useI18n();
  const notFound = variant === "notFound";
  const Icon = notFound ? SearchX : AlertTriangle;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 lg:py-10">
      {back && <BackLink {...back} />}
      <div role={notFound ? undefined : "alert"} className="mx-auto mt-16 max-w-md text-center">
        <Icon className={`mx-auto h-12 w-12 ${notFound ? "text-gray-400" : "text-harvest-500"}`} aria-hidden="true" />
        <h1 className="mt-4 text-xl font-semibold text-gray-900">
          {t(notFound ? "listing.notFoundTitle" : "listing.errorTitle")}
        </h1>
        <p className="mt-2 text-gray-600">{t(notFound ? "listing.notFoundText" : "listing.errorText")}</p>
        {!notFound && onRetry && (
          <Button onClick={onRetry} className="mt-6 rounded-md bg-green-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700">
            {t("listing.retry")}
          </Button>
        )}
      </div>
    </main>
  );
}
