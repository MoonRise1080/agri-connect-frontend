import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Dialog } from "radix-ui";
import { ChevronLeft, ChevronRight, ImageOff, X } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { fullScreenPhotoProps, galleryPhotoProps, thumbnailPhotoProps } from "@/lib/listingPhotos";

/** Index of the selected slide, kept in step with an Embla carousel. */
function useSelectedIndex(emblaApi, initial = 0) {
  const [selected, setSelected] = useState(initial);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelected(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect).on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect).off("reInit", onSelect);
    };
  }, [emblaApi]);

  return selected;
}

function ArrowButton({ direction, onClick, label, className = "" }) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`absolute top-1/2 -translate-y-1/2 ${direction === "prev" ? "left-3" : "right-3"} rounded-full bg-black/45 p-2 text-white backdrop-blur-sm transition-colors hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${className}`}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}

function Counter({ index, total }) {
  const { t } = useI18n();
  return (
    <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white">
      {t("listing.photoCount").replace("{n}", index + 1).replace("{total}", total)}
    </span>
  );
}

/** Full-screen viewer: swipe, arrows, ←/→ keys, Esc or × to close. */
function Lightbox({ images, alt, startIndex, onClose }) {
  const { t } = useI18n();
  const [emblaRef, emblaApi] = useEmblaCarousel({ startIndex });
  const selected = useSelectedIndex(emblaApi, startIndex);
  const many = images.length > 1;

  const onKeyDown = (event) => {
    if (event.key === "ArrowLeft") emblaApi?.scrollPrev();
    if (event.key === "ArrowRight") emblaApi?.scrollNext();
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose(emblaApi?.selectedScrollSnap() ?? startIndex)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/95" />
        <Dialog.Content
          onKeyDown={onKeyDown}
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col focus:outline-none"
        >
          <Dialog.Title className="sr-only">{t("listing.photosTitle")}</Dialog.Title>

          <div className="flex items-center justify-between px-4 py-3 text-white">
            <span className="text-sm">
              {t("listing.photoCount").replace("{n}", selected + 1).replace("{total}", images.length)}
            </span>
            <Dialog.Close
              aria-label={t("listing.closePhotos")}
              className="rounded-full p-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
            >
              <X className="h-6 w-6" />
            </Dialog.Close>
          </div>

          <div className="relative min-h-0 flex-1">
            <div className="h-full overflow-hidden" ref={emblaRef}>
              <div className="flex h-full">
                {images.map((src, i) => (
                  <div key={src + i} className="flex h-full min-w-0 flex-[0_0_100%] items-center justify-center px-4 pb-4">
                    <img
                      {...fullScreenPhotoProps(src)}
                      alt={t("listing.photoAlt").replace("{title}", alt).replace("{n}", i + 1)}
                      className="h-full w-full object-contain"
                    />
                  </div>
                ))}
              </div>
            </div>
            {many && (
              <>
                <ArrowButton direction="prev" label={t("listing.previousPhoto")} onClick={() => emblaApi?.scrollPrev()} />
                <ArrowButton direction="next" label={t("listing.nextPhoto")} onClick={() => emblaApi?.scrollNext()} />
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * Listing photos (FE-2.1.1): a swipeable main image (Embla), arrows and a counter,
 * a thumbnail strip, and a full-screen lightbox when the main image is clicked.
 * `images`: URLs (the listing's `image_urls`); `alt`: the listing title.
 */
export default function ImageGallery({ images = [], alt = "" }) {
  const { t } = useI18n();
  const photos = images.filter(Boolean);
  const [emblaRef, emblaApi] = useEmblaCarousel();
  const selected = useSelectedIndex(emblaApi);
  const [lightboxAt, setLightboxAt] = useState(null);
  const many = photos.length > 1;

  const scrollTo = useCallback((i) => emblaApi?.scrollTo(i), [emblaApi]);

  const closeLightbox = (index) => {
    setLightboxAt(null);
    emblaApi?.scrollTo(index, true);
  };

  if (photos.length === 0) {
    return (
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border border-gray-200 bg-gray-100 text-gray-500">
        <ImageOff className="h-10 w-10" aria-hidden="true" />
        <span className="text-sm">{t("listing.noPhotos")}</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex">
            {photos.map((src, i) => (
              <button
                key={src + i}
                type="button"
                onClick={() => setLightboxAt(i)}
                aria-label={t("listing.openPhoto").replace("{n}", i + 1)}
                className="aspect-[4/3] min-w-0 flex-[0_0_100%] cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-green-600"
              >
                <img
                  {...galleryPhotoProps(src, i === 0 ? "eager" : "lazy")}
                  alt={t("listing.photoAlt").replace("{title}", alt).replace("{n}", i + 1)}
                  className="h-full w-full object-contain"
                />
              </button>
            ))}
          </div>
        </div>
        {many && (
          <>
            <ArrowButton direction="prev" label={t("listing.previousPhoto")} onClick={() => emblaApi?.scrollPrev()} />
            <ArrowButton direction="next" label={t("listing.nextPhoto")} onClick={() => emblaApi?.scrollNext()} />
            <Counter index={selected} total={photos.length} />
          </>
        )}
      </div>

      {many && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {photos.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => scrollTo(i)}
              aria-label={t("listing.showPhoto").replace("{n}", i + 1)}
              aria-current={i === selected}
              className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-gray-100 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 ${
                i === selected ? "border-green-600" : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <img {...thumbnailPhotoProps(src)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {lightboxAt !== null && (
        <Lightbox images={photos} alt={alt} startIndex={lightboxAt} onClose={closeLightbox} />
      )}
    </div>
  );
}
