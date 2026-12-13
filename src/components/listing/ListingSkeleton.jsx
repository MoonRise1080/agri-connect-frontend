import { useI18n } from "@/i18n/languageContext";

function Bone({ className = "" }) {
  return <div className={`rounded-md bg-gray-200 ${className}`} />;
}

/** Placeholder with the shape of ListingDetailsLayout while a listing loads (FE-2.1.5). */
export default function ListingSkeleton() {
  const { t } = useI18n();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:py-10" aria-busy="true">
      <span className="sr-only">{t("listing.loading")}</span>
      <div className="animate-pulse motion-reduce:animate-none" aria-hidden="true">
        <Bone className="mb-4 h-4 w-32" />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="space-y-3">
            <Bone className="aspect-[4/3] w-full rounded-xl" />
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((i) => (
                <Bone key={i} className="h-16 w-20 rounded-lg" />
              ))}
            </div>
          </div>
          <div className="space-y-5">
            <div className="space-y-3">
              <Bone className="h-5 w-24 rounded-full" />
              <Bone className="h-8 w-3/4" />
              <Bone className="h-7 w-40" />
            </div>
            <Bone className="h-40 w-full rounded-xl" />
            <Bone className="h-11 w-full rounded-md" />
            <Bone className="h-32 w-full rounded-xl" />
          </div>
        </div>
        <Bone className="mt-10 h-6 w-32" />
        <Bone className="mt-3 h-28 w-full rounded-xl" />
      </div>
    </main>
  );
}
