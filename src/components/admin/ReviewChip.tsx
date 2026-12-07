import { REVIEW_LABELS } from "@/lib/adminRealtors";
import type { ReviewStatus } from "@/lib/profile";
import { cn } from "@/lib/cn";

const TONES: Record<ReviewStatus, string> = {
  incomplete: "bg-surface-2 text-muted",
  pending: "bg-gold/15 text-gold",
  approved: "bg-verified/12 text-verified",
  rejected: "bg-rose-500/12 text-rose-500",
};

/** A realtor profile's admin review status, as a pill. */
export function ReviewChip({ status, className }: { status: ReviewStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONES[status],
        className,
      )}
    >
      {REVIEW_LABELS[status]}
    </span>
  );
}
