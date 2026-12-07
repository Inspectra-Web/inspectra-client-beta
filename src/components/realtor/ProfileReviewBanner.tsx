import type { ComponentType } from "react";
import { CircleCheck, Clock, PencilLine, Undo2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import type { ProfileReview } from "@/lib/profile";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";

interface Look {
  Icon: ComponentType<{ className?: string }>;
  tone: string;
  title: string;
}

const LOOKS: Record<ProfileReview["status"], Look> = {
  incomplete: { Icon: PencilLine, tone: "bg-surface-2 text-faint", title: "Finish your profile" },
  pending: { Icon: Clock, tone: "bg-gold/15 text-gold", title: "Your profile is under review" },
  approved: { Icon: CircleCheck, tone: "bg-verified/12 text-verified", title: "Your profile is approved" },
  rejected: { Icon: Undo2, tone: "bg-rose-500/12 text-rose-500", title: "Your profile needs changes" },
};

/**
 * Where the realtor's profile stands with our team. Only an approved profile is shown to
 * buyers or may list, so every state says what that means for them and what to do next.
 */
export function ProfileReviewBanner({
  review,
  identityVerified,
  onEdit,
}: {
  review: ProfileReview;
  identityVerified: boolean;
  onEdit: () => void;
}) {
  const { status } = review;
  const { Icon, tone, title } = LOOKS[status];

  const body = {
    incomplete:
      "Fill in every field marked with an asterisk. Your profile then goes to our team for review, and once approved, buyers can find you and you can list properties.",
    pending: `We are reviewing your profile${review.submittedAt ? `, sent on ${formatDate(review.submittedAt)}` : ""}. We will email you when it is approved. Until then, buyers cannot see your profile and you cannot list properties.`,
    approved: identityVerified
      ? "Buyers can find you, and you can list properties. Changing your photo, self description or agency sends your profile back for review."
      : "Verify your identity next. Once you do, buyers can find you and you can list properties.",
    rejected:
      "Our team asked for the changes below. Update your profile and save it, and it goes back for review.",
  }[status];

  return (
    <div
      className={cn(
        "rounded-2xl border bg-surface p-5 max-sm:p-4",
        status === "rejected" ? "border-rose-500/30" : "border-line",
      )}
    >
      <div className="flex items-start gap-4 max-sm:flex-col">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tone)}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>

          {status === "rejected" && review.reason && (
            <blockquote className="mt-3 whitespace-pre-line rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-sm leading-relaxed text-ink">
              {review.reason}
            </blockquote>
          )}
        </div>

        {(status === "incomplete" || status === "rejected") && (
          <button
            type="button"
            onClick={onEdit}
            className={cn(buttonClasses("brand", "md"), "shrink-0 max-sm:w-full")}
          >
            <PencilLine className="size-4" aria-hidden />
            {status === "rejected" ? "Update profile" : "Complete profile"}
          </button>
        )}
      </div>
    </div>
  );
}
