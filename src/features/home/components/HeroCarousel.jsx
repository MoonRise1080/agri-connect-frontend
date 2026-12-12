import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";

export default function HeroCarousel() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [Autoplay()]);
  const [selectedIndex, setSelectedIndex] = useState(0); // Track active slide
  const [scrollSnaps, setScrollSnaps] = useState([]);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  // Update selected dot when Embla changes
  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;

    onSelect(); // Set initial
    setScrollSnaps(emblaApi.scrollSnapList());

    emblaApi.on("select", onSelect);
  }, [emblaApi, onSelect]);

  const images = [
    "https://www.worldbank.org/content/dam/Worldbank/Highlights%20&%20Features/sar/bangladesh/bd-natp-1-735x490.jpg",
    "https://www.discoverybangladesh.com/images/agriculture.jpg",
    "https://today.thefinancialexpress.com.bd/uploads/1707663581.jpg",
    "https://bracusa.org/wp-content/uploads/2024/01/world-economic-forum-agriculture.jpg",
  ];
  //"https://bracusa.org/wp-content/uploads/2024/01/world-economic-forum-agriculture.jpg",
  return (
    <div className="relative max-w-8xl mx-auto">
      <div className="embla overflow-hidden" ref={emblaRef}>
        <div className="embla__container flex">
          {images.map((img, index) => (
            <div
              key={index}
              className="embla__slide flex-[0_0_80%] min-w-0 pl-4"
            >
              <div className="relative h-110">
                <img
                  src={`${img}?format=webp&width=800`}
                  alt={`Slide ${index + 1}`}
                  className="w-full h-full object-cover rounded-2xl shadow-xl"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Navigation arrows */}
      <button
        className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/30 backdrop-blur-sm rounded-full p-2 z-20 hover:bg-white/50"
        onClick={scrollPrev}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
      </button>
      <button
        className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/30 backdrop-blur-sm rounded-full p-2 z-20 hover:bg-white/50"
        onClick={scrollNext}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
      </button>

      {/* Dots indicator */}
      <div className="flex justify-center mt-4 space-x-2">
        {scrollSnaps.map((_, index) => (
          <button
            key={index}
            className={`w-3 h-3 rounded-full transition-colors ${
              index === selectedIndex ? "bg-green-600" : "bg-gray-300"
            }`}
            onClick={() => emblaApi?.scrollTo(index)}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
