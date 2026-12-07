import { Link } from "react-router";
import { ArrowRight, Circle, Clock, ScanFace, ShieldAlert, UserRound } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { useProfile } from "@/lib/profile";
import { cn } from "@/lib/cn";

// Both strings are the server's (listingEligibility and APPROVAL in profile.service.ts).
const IDENTITY = "a verified identity";
const APPROVAL = "an approved profile";

/**
 * Why this realtor cannot list a property yet. The missing items come from the server
 * (listingEligibility in profile.service.ts) and are rendered as sent, so the panel and
 * the 403 behind the composer can never disagree about the rule.
 *
 * The CTAs follow where each gap is fixed: profile fields on the Settings tab, the
 * identity check on its own tab. The admin review is fixed by the realtor only when it
 * was sent back; while it is pending there is nothing for them to do but wait.
 */
export function ListingGate({
  missing,
  className,
}: {
  missing: string[];
  className?: string;
}) {
  const { data: profile } = useProfile();
  const review = profile?.review;

  const identity = missing.includes(IDENTITY);
  const approval = missing.includes(APPROVAL);
  const rejected = approval && review?.status === "rejected";
  const underReview = approval && review?.status === "pending";
  const fields = missing.filter((item) => item !== IDENTITY && item !== APPROVAL);
  const editProfile = fields.length > 0 || rejected;
  // Nothing left for the realtor to do but wait on the review.
  const onlyWaiting = underReview && missing.length === 1;

  const label = (item: string) =>
    item !== APPROVAL
      ? item
      : rejected
        ? "an approved profile (changes requested)"
        : underReview
          ? "an approved profile (under review)"
          : item;

  return (
    <section
      className={cn(
        "rounded-2xl border border-dashed border-line bg-surface p-8 max-sm:p-6",
        className,
      )}
    >
      <span className="grid size-12 place-items-center rounded-2xl bg-surface-2 text-faint">
        <ShieldAlert className="size-6" aria-hidden />
      </span>

      <h2 className="display mt-5 text-2xl text-ink">
        {onlyWaiting ? "Your profile is under review" : "Finish your setup before you list"}
      </h2>
      <p className="mt-2 max-w-lg leading-relaxed text-muted">
        {onlyWaiting
          ? "A listing carries your name to the buyer, so our team approves every realtor profile before it can list. You have done everything on your side."
          : "A listing carries your name to the buyer, so INSPECTRA has to know who is behind it first. Here is what is still missing."}
      </p>

      <ul className="mt-6 space-y-2.5">
        {missing.map((item) => (
          <li key={item} className="flex items-center gap-2.5 text-sm text-ink">
            {item === APPROVAL && underReview ? (
              <Clock className="size-3.5 shrink-0 text-gold" aria-hidden />
            ) : (
              <Circle className="size-3.5 shrink-0 text-faint" aria-hidden />
            )}
            <span className="first-letter:uppercase">{label(item)}</span>
          </li>
        ))}
      </ul>

      {underReview && (
        <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted">
          Our team is reviewing your profile. We will email you when it is approved.
        </p>
      )}

      {rejected && review?.reason && (
        <div className="mt-5 max-w-lg rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-rose-500">
            Changes requested
          </p>
          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink">
            {review.reason}
          </p>
        </div>
      )}

      {(editProfile || identity) && (
        <div className="mt-7 flex flex-wrap gap-3">
          {editProfile && (
            <Link to="/realtor/account?tab=settings" className={buttonClasses("brand", "md")}>
              <UserRound className="size-4" aria-hidden />
              {rejected && !fields.length ? "Update your profile" : "Complete your profile"}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
          {identity && (
            <Link
              to="/realtor/account?tab=identity"
              className={buttonClasses(editProfile ? "outline" : "brand", "md")}
            >
              <ScanFace className="size-4" aria-hidden />
              Verify your identity
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
