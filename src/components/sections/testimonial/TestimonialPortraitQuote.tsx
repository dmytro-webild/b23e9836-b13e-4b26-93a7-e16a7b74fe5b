import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import useEmblaCarousel from "embla-carousel-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useKitMotion } from "@/components/kit/kitMotion";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type Review = { quote: string; name: string; role?: string };

type TestimonialPortraitQuoteProps = {
  label?: string;
  title?: string;
  items?: Review[];
  ariaLabel?: string;
  className?: string;
};

const DEFAULT_ITEMS: Review[] = [
  { quote: "Ostra found the idea at the heart of our product and gave it a calm, distinctive voice. Every screen now feels considered and easy to use.", name: "Mara Voss", role: "Founder, Halden" },
  { quote: "They listened for weeks before drawing a single line. The identity they made still feels right three years and two new cafes later.", name: "Jonas Reid", role: "Owner, Marlo Coffee" },
  { quote: "Our new site finally shows the work the way we see it. Enquiries doubled in the first season and the team loves updating it.", name: "Sanne Bakker", role: "Partner, Vinter Architects" },
];

const Arrow = ({ flip }: { flip?: boolean }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className={cn("size-[18px]", flip && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M3 10h14M11 4l6 6-6 6" />
  </svg>
);

export default function TestimonialPortraitQuote({
  label = "08 / Client words",
  title = "Built side by side.",
  items = DEFAULT_ITEMS,
  ariaLabel,
  className,
}: TestimonialPortraitQuoteProps) {
  const reduce = useReducedMotion();
  const kit = useKitMotion();
  const [emblaRef, emblaApi] = useEmblaCarousel({ align: "start", loop: items.length > 1, duration: 30 });
  const [current, setCurrent] = useState(0);

  const sync = useCallback(() => {
    if (emblaApi) setCurrent(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    sync();
    emblaApi.on("select", sync).on("reInit", sync);
    return () => {
      emblaApi.off("select", sync).off("reInit", sync);
    };
  }, [emblaApi, sync]);

  const words = title.trim().split(/\s+/).filter(Boolean);
  const steps = Math.max(1, label.length);
  const typed = steps * 0.02;
  const pad = (n: number) => String(n).padStart(2, "0");

  if (!items.length) return null;

  return (
    <section aria-label={ariaLabel ?? "Testimonials"} className={cn("relative py-[var(--section-space)] text-foreground", className)}>
      <div className="kit-glass mx-auto flex w-[var(--container)] flex-col p-[1.375rem] lg:p-[clamp(2rem,3.5vw,3.5rem)]">
        {label && (
          <div className="flex items-center gap-[14px] font-mono text-[length:var(--text-label)] uppercase leading-[1.5]">
            {label && (
              <motion.p
                initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
                whileInView={{ clipPath: "inset(0 0% 0 0)" }}
                viewport={{ once: true }}
                transition={{ duration: typed, ease: (t: number) => Math.floor(t * steps) / steps }}
                className="whitespace-nowrap"
              >
                {label}
              </motion.p>
            )}
          </div>
        )}
        {words.length > 0 && (
          <h2 aria-label={title} className="mt-[1.75rem] max-w-[14em] text-balance text-[length:var(--text-h2)] leading-none tracking-[-0.045em] lg:mt-[2.5rem]">
            {words.map((word, i) => (
              <div key={i} aria-hidden="true" className="mr-[0.25em] -mb-[0.15em] inline-block overflow-hidden pb-[0.15em] align-top last:mr-0">
                <motion.div
                  initial={reduce ? false : { y: "110%" }}
                  whileInView={{ y: "0%" }}
                  viewport={{ once: true }}
                  transition={{ duration: kit.slow, ease: kit.ease, delay: typed * 0.5 + i * 0.04 }}
                >
                  {word}
                </motion.div>
              </div>
            ))}
          </h2>
        )}

        <div className="mt-[clamp(1.5rem,3vw,3rem)] max-w-[54rem]">
          <div ref={emblaRef} className="min-w-0 cursor-grab overflow-hidden active:cursor-grabbing">
            <div className="flex">
              {items.map((item, index) => {
                const on = index === current;
                const lines = item.quote.trim().split(/\s+/);
                return (
                  <figure key={index} aria-roledescription="slide" aria-label={`${index + 1} of ${items.length}`} className="min-w-0 shrink-0 grow-0 basis-full">
                    <blockquote aria-label={item.quote} className="text-balance text-[length:clamp(1.375rem,0.9rem+1.9vw,2.375rem)] leading-[1.18] tracking-[-0.035em]">
                      {lines.map((word, i) => (
                        <div key={i} aria-hidden="true" className="mr-[0.25em] -mb-[0.15em] inline-block overflow-hidden pb-[0.15em] align-top last:mr-0">
                          <motion.div
                            initial={false}
                            animate={reduce || on ? { y: "0%" } : { y: "-110%" }}
                            transition={{ duration: on ? kit.base : kit.fast, ease: kit.ease, delay: on ? 0.2 + i * 0.012 : 0 }}
                          >
                            {word}
                          </motion.div>
                        </div>
                      ))}
                    </blockquote>
                    <figcaption className="mt-[1.75rem] flex flex-col gap-[4px]">
                      <p className="text-[length:var(--text-body)] leading-[1.5]">{item.name}</p>
                      {item.role && <p className="font-mono text-[length:var(--text-label)] leading-[1.5] text-muted-foreground">{item.role}</p>}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-[2rem] flex items-center justify-between gap-6 border-t border-border pt-[20px]">
          <p className="whitespace-nowrap font-mono text-[length:var(--text-label)] leading-[1.5]">
            {pad(current + 1)} / {pad(items.length)}
          </p>
          {items.length > 1 && (
            <div className="flex gap-[12px]">
              <button
                type="button"
                aria-label="Previous"
                onClick={() => emblaApi?.scrollPrev()}
                className="flex size-[48px] items-center justify-center rounded-full border border-foreground/30 transition-colors duration-300 hover:border-foreground hover:bg-foreground hover:text-background"
              >
                <Arrow flip />
              </button>
              <button
                type="button"
                aria-label="Next"
                onClick={() => emblaApi?.scrollNext()}
                className="flex size-[48px] items-center justify-center rounded-full border border-foreground/30 transition-colors duration-300 hover:border-foreground hover:bg-foreground hover:text-background"
              >
                <Arrow />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
