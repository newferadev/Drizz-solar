import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ServiceItem {
  slug: string;
  icon: LucideIcon;
  title: string;
  text: string;
  image?: string;
  featured?: boolean;
}

export function ServicesCarousel({ services }: { services: ServiceItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const count = services.length;

  const updateIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const cards = Array.from(track.children) as HTMLElement[];
    const left = track.scrollLeft;
    let nearest = 0;
    let best = Number.POSITIVE_INFINITY;
    cards.forEach((card, i) => {
      const distance = Math.abs(card.offsetLeft - left);
      if (distance < best) {
        best = distance;
        nearest = i;
      }
    });
    setIndex(nearest);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.addEventListener("scroll", updateIndex, { passive: true });
    updateIndex();
    return () => track.removeEventListener("scroll", updateIndex);
  }, [updateIndex]);

  const scrollToCard = (next: number) => {
    const track = trackRef.current;
    if (!track) return;
    const target = Math.max(0, Math.min(count - 1, next));
    const card = track.children[target] as HTMLElement | undefined;
    if (!card) return;
    setIndex(target);
    track.scrollTo({ left: card.offsetLeft, behavior: reduced ? "auto" : "smooth" });
  };

  const atStart = index === 0;
  const atEnd = index === count - 1;

  return (
    <div className="mt-10">
      <div
        ref={trackRef}
        className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 hide-scrollbar"
        role="region"
        aria-roledescription="carousel"
        aria-label="Our solar services"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            scrollToCard(index + 1);
          }
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            scrollToCard(index - 1);
          }
        }}
      >
        {services.map((service, position) => {
          const Icon = service.icon;
          const dark = Boolean(service.featured);
          return (
            <Link
              key={service.slug}
              to={`/solutions/${service.slug}`}
              aria-roledescription="slide"
              aria-label={`${position + 1} of ${count}: ${service.title}`}
              className={cn(
                "group relative flex w-[86%] shrink-0 snap-start flex-col overflow-hidden rounded-[1.75rem] border transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]",
                dark
                  ? "border-brand-500/30 bg-white"
                  : "border-line bg-white hover:border-brand-500/30",
              )}
            >
              <div className="relative h-44 overflow-hidden bg-brand-50">
                {service.image ? (
                  <img
                    src={service.image}
                    alt={service.title}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-brand-500">
                    <Icon className="h-10 w-10" />
                  </div>
                )}
                {dark ? (
                  <span className="absolute left-4 top-4 rounded-full bg-sun-rise px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-brand-950">
                    Most requested
                  </span>
                ) : null}
              </div>

              <div className="relative flex flex-1 flex-col p-6">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-xl font-semibold tracking-tight">{service.title}</h3>
                  <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted/50 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-brand-700" />
                </div>
                <p className="mt-2 flex-1 text-sm leading-6 text-muted">{service.text}</p>
                <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-xs font-bold text-brand-800 transition group-hover:bg-brand-500 group-hover:text-white">
                  Learn more <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2" role="tablist" aria-label="Choose a service slide">
          {services.map((service, position) => (
            <button
              key={service.slug}
              type="button"
              role="tab"
              aria-selected={position === index}
              aria-label={`Go to ${service.title}`}
              onClick={() => scrollToCard(position)}
              className={cn(
                "h-2 rounded-full transition-all",
                position === index ? "w-7 bg-brand-700" : "w-2 bg-brand-900/15 hover:bg-brand-900/30",
              )}
            />
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-[11px] font-bold tabular text-muted sm:block">
            {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <button
            type="button"
            aria-label="Previous service"
            onClick={() => scrollToCard(index - 1)}
            disabled={atStart}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-brand-500/40 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next service"
            onClick={() => scrollToCard(index + 1)}
            disabled={atEnd}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-brand-950 text-white transition hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
