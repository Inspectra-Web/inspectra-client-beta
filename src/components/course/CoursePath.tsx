import { Blocks, Coins, CreditCard, Sparkles, type LucideIcon } from "lucide-react";

import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { formatPriceFull } from "@/lib/format";

export function CoursePath({ price }: { price: number }) {
  const steps: { title: string; body: string; Icon: LucideIcon }[] = [
    {
      title: `Enrol for ${formatPriceFull(price)}`,
      body: "One form, one payment. Your realtor account and your course open together.",
      Icon: CreditCard,
    },
    {
      title: "Make videos that sell",
      body: "AI storytelling that turns your listings into videos buyers watch to the end, then call you about.",
      Icon: Sparkles,
    },
    {
      title: "Understand digital assets",
      body: "Blockchain in plain language, and how to hold and use what you earn safely.",
      Icon: Blocks,
    },
    {
      title: "Earn on every deal",
      body: "A reward in dollars on every transaction you close through INSPECTRA.",
      Icon: Coins,
    },
  ];

  return (
    <section className="py-28 max-lg:py-20 max-sm:py-16">
      <Container>
        <SectionHeading
          eyebrow="How it works"
          title="From your first lesson to your first reward"
          intro="Four steps, and you can take every one of them on your phone."
        />

        {/* Each card spans three shared rows (head, title, body), so they line up across
            the row even when one title wraps. */}
        <ol className="mt-16 grid grid-cols-4 gap-x-5 gap-y-5 max-lg:grid-cols-2 max-sm:mt-12 max-sm:grid-cols-1">
          {steps.map(({ title, body, Icon }, i) => (
            <li key={title} className="row-span-3 grid grid-rows-subgrid">
              <Reveal
                y={16}
                delay={i * 0.06}
                className="row-span-3 grid grid-rows-subgrid gap-y-0 rounded-2xl border border-line bg-surface p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-full bg-brand/10 text-brand-ink">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="display text-3xl tabular-nums text-line">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-semibold leading-snug text-ink">{title}</h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{body}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
