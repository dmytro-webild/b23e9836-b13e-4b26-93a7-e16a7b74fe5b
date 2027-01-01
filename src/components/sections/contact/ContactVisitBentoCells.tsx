import { useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useKitMotion } from "@/components/kit/kitMotion";
import { useSiteForm } from "@/components/kit/submitForm";
import { directionsHref, emailHref, filledHours, phoneHref, todayKey, type VisitDetails } from "@/components/kit/visitDetails";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type ContactVisitBentoCellsProps = VisitDetails & {
  tag?: string;
  title?: string;
  openTitle?: string;
  findLabel?: string;
  callLabel?: string;
  writeLabel?: string;
  askTime?: boolean;
  nameLabel?: string;
  emailLabel?: string;
  dayLabel?: string;
  timeLabel?: string;
  messageLabel?: string;
  submitText?: string;
  sentText?: string;
  sendingText?: string;
  errorText?: string;
  ariaLabel?: string;
  className?: string;
};

const ContactVisitBentoCells = ({
  tag = "12 / Contact",
  title = "Drop in or write to us.",
  openTitle = "Studio hours",
  hours = [],
  address = "",
  phone = "",
  email = "",
  findLabel = "Find us",
  callLabel = "Call",
  writeLabel = "Write",
  askTime = false,
  nameLabel = "Your name",
  emailLabel = "Your email",
  dayLabel = "Day",
  timeLabel = "Time",
  messageLabel = "Message",
  submitText = "Send message",
  sentText = "Sent, thank you",
  sendingText = "Sending...",
  errorText = "Not sent, please try again",
  ariaLabel,
  className,
}: ContactVisitBentoCellsProps) => {
  const reduce = Boolean(useReducedMotion());
  const kit = useKitMotion();
  const form = useSiteForm();
  const uid = useId();
  const [minDay] = useState(todayKey);
  const rows = filledHours(hours);
  const ways = [
    { label: findLabel, value: address, href: directionsHref(address), external: true },
    { label: callLabel, value: phone, href: phoneHref(phone), external: false },
    { label: writeLabel, value: email, href: emailHref(email), external: false },
  ].filter((way) => way.value.trim());
  const fields = [
    { name: "name", label: nameLabel, type: "text", autoComplete: "name", min: undefined },
    { name: "email", label: emailLabel, type: "email", autoComplete: "email", min: undefined },
    ...(askTime
      ? [
          { name: "day", label: dayLabel, type: "date", autoComplete: "off", min: minDay },
          { name: "time", label: timeLabel, type: "time", autoComplete: "off", min: undefined },
        ]
      : []),
  ];
  const tagSteps = tag.length;
  const words = title.split(/\s+/).filter(Boolean);
  const cell = (order: number) => ({
    hide: { clipPath: "inset(100% 0% 0% 0%)" },
    show: { clipPath: "inset(0% 0% 0% 0%)", transition: { duration: kit.slow, ease: kit.ease, delay: order * 0.08 } },
  });

  return (
    <section aria-label={ariaLabel ?? title} className={cn("relative py-[var(--section-space)] text-foreground", className)}>
      <div className="kit-glass mx-auto flex w-[var(--container)] flex-col bg-[color-mix(in_srgb,var(--glass)_88%,transparent)] p-[1.375rem] lg:p-[clamp(2rem,3vw,3rem)]">
        {tag && (
          <motion.p
            initial={reduce ? false : { clipPath: "inset(0% 100% 0% 0%)" }}
            whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
            viewport={{ once: true }}
            transition={{ duration: tagSteps * 0.02, ease: (t: number) => Math.ceil(t * tagSteps) / tagSteps }}
            className="mb-[1.75rem] self-start whitespace-nowrap font-[family-name:var(--font-label)] text-[length:var(--text-label)] uppercase leading-[1.5] lg:mb-[2.5rem]"
          >
            {tag}
          </motion.p>
        )}
        <h2 className="max-w-[12em] text-balance text-[length:var(--text-h2)] [overflow-wrap:anywhere]">
          <div className="sr-only">{title}</div>
          <motion.div aria-hidden="true" initial={reduce ? false : "hide"} whileInView="show" viewport={{ once: true }}>
            {words.map((word, index) => (
              <div key={index} className={cn("-mb-[0.15em] -mt-[0.3em] inline-block overflow-hidden pb-[0.15em] pt-[0.3em] align-bottom", index < words.length - 1 && "mr-[0.25em]")}>
                <motion.div
                  variants={{ hide: { y: "130%" }, show: { y: "0%" } }}
                  transition={{ duration: kit.base, ease: kit.ease, delay: tagSteps * 0.02 + index * 0.04 }}
                  className="inline-block"
                >
                  {word}
                </motion.div>
              </div>
            ))}
          </motion.div>
        </h2>

        <motion.div
          initial={reduce ? false : "hide"}
          whileInView="show"
          viewport={{ once: true, margin: "0px 0px -8% 0px" }}
          className="mt-[clamp(1.5rem,3vw,3rem)] grid grid-cols-1 gap-[0.75rem] lg:grid-cols-12 lg:gap-[1rem]"
        >
          {rows.length > 0 && (
            <motion.div variants={cell(0)} className="kit-card flex min-w-0 flex-col justify-between gap-[clamp(1.75rem,3vw,3rem)] p-[clamp(1.25rem,1.8vw,1.75rem)] lg:col-span-5 lg:col-start-8 lg:row-start-1">
              <h3 className="text-balance text-[length:var(--text-h3)] leading-[1.1] [overflow-wrap:anywhere]">{openTitle}</h3>
              <ul className="flex flex-col">
                {rows.map((row, index) => (
                  <li key={index} className={cn("flex flex-col gap-[0.5rem] border-t border-foreground/15", rows.length > 4 ? "py-[0.875rem] last:pb-0" : "py-[1.25rem] last:pb-0")}>
                    <p className="font-[family-name:var(--font-label)] text-[length:var(--text-label)] uppercase leading-[1.5] text-muted-foreground [overflow-wrap:anywhere]">{row.day}</p>
                    <p className={cn("text-balance leading-[1.1] tabular-nums tracking-[var(--heading-tracking)] [overflow-wrap:anywhere]", rows.length > 4 ? "text-[length:var(--text-body-lg)]" : "text-[length:var(--text-h3)]")}>{row.hours}</p>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}

          <motion.form
            variants={cell(1)}
            onSubmit={form.onSubmit}
            className={cn("kit-card relative flex min-w-0 flex-col gap-[clamp(1.5rem,2.4vw,2rem)] p-[clamp(1.25rem,1.8vw,1.75rem)] lg:row-start-1", rows.length > 0 ? "lg:col-span-7 lg:col-start-1" : "lg:col-span-12")}
          >
            {form.honeypot}
            <div className="grid grid-cols-1 gap-x-[var(--gap)] gap-y-[clamp(1.5rem,2.4vw,2rem)] sm:grid-cols-2">
              {fields.map((field) => (
                <div key={field.name} className="flex min-w-0 flex-col gap-[0.25rem]">
                  <label htmlFor={`${uid}-${field.name}`} className="font-[family-name:var(--font-label)] text-[length:var(--text-label)] uppercase leading-[1.5]">{field.label}</label>
                  <input id={`${uid}-${field.name}`} name={field.name} type={field.type} min={field.min} required autoComplete={field.autoComplete} className="h-[3rem] w-full min-w-0 appearance-none rounded-none border-b border-foreground/40 bg-transparent text-[length:var(--text-body-lg)] tracking-[-0.03em] text-foreground outline-none transition-colors duration-300 [color-scheme:dark] focus:border-foreground" />
                </div>
              ))}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-[0.25rem]">
              <label htmlFor={`${uid}-message`} className="font-[family-name:var(--font-label)] text-[length:var(--text-label)] uppercase leading-[1.5]">{messageLabel}</label>
              <textarea id={`${uid}-message`} name="message" required={!askTime} rows={askTime ? 2 : 4} className="w-full min-w-0 flex-1 resize-none rounded-none border-b border-foreground/40 bg-transparent py-[0.75rem] text-[length:var(--text-body-lg)] leading-[1.3] tracking-[-0.03em] text-foreground outline-none transition-colors duration-300 focus:border-foreground" />
            </div>
            <button type="submit" disabled={form.sent || form.sending} className="btn-primary min-h-[3.25rem] w-full max-w-full disabled:cursor-default lg:w-auto lg:min-w-[15rem] lg:self-start">
              <p className="btn-label">{form.sent ? sentText : form.sending ? sendingText : form.failed ? errorText : submitText}</p>
            </button>
            <p role="status" className="sr-only">{form.sent ? sentText : form.failed ? errorText : ""}</p>
          </motion.form>

          {ways.length > 0 && (
            <motion.ul variants={cell(2)} className="grid min-w-0 grid-cols-1 gap-[0.75rem] lg:col-span-12 lg:auto-cols-fr lg:grid-flow-col lg:gap-[1rem]">
              {ways.map((way, index) => (
                <li key={index} className="min-w-0">
                  <a href={way.href} target={way.external ? "_blank" : undefined} rel={way.external ? "noopener noreferrer" : undefined} className="kit-card group flex h-full min-w-0 items-stretch outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-[clamp(0.75rem,2vw,2rem)] p-[clamp(1.25rem,1.8vw,1.75rem)]">
                      <p className="font-[family-name:var(--font-label)] text-[length:var(--text-label)] uppercase leading-[1.5] text-muted-foreground">{way.label}</p>
                      <p className="text-balance text-[length:var(--text-body-lg)] leading-[1.25] tracking-[-0.03em] [overflow-wrap:anywhere]">{way.value}</p>
                    </div>
                    {way.external && (
                      <div className="flex w-[clamp(3.25rem,5vw,4.5rem)] shrink-0 items-center justify-center bg-accent text-accent-foreground">
                        <svg aria-hidden="true" viewBox="0 0 12 12" className="size-[1.125rem] transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.1">
                          <path d="M2.5 9.5l7-7M4 2.5h5.5V8" />
                        </svg>
                      </div>
                    )}
                  </a>
                </li>
              ))}
            </motion.ul>
          )}
        </motion.div>
      </div>
    </section>
  );
};

export default ContactVisitBentoCells;
