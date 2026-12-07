import { useState } from "react";
import { toast } from "react-toastify";
import { CircleCheck, Loader2, Undo2 } from "lucide-react";
import { Panel } from "@/components/dashboard/Panel";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/Dialog";
import { ReviewChip } from "@/components/admin/ReviewChip";
import { apiMessage } from "@/lib/api";
import { useReviewRealtorProfile } from "@/lib/adminRealtors";
import type { ProfileReview } from "@/lib/profile";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";

// Mirrors PROFILE_REASON_MAX in server/src/validators/admin.validator.ts.
const REASON_MAX = 1000;

const SUMMARY: Record<ProfileReview["status"], string> = {
  incomplete:
    "This realtor has not filled in every required detail yet, so there is nothing to review.",
  pending: "Waiting for your review. Check the photo, name, bio and agency below before you decide.",
  approved: "This profile is approved. If something on it turns out to be wrong, send it back.",
  rejected:
    "Sent back to the realtor. It returns to the queue when they save their changes, or you can approve it now.",
};

/** The admin's verdict on a realtor profile: only an approved one is public or may list. */
export function ProfileReviewPanel({
  realtorId,
  name,
  review,
  identityVerified,
}: {
  realtorId: string;
  name: string;
  review: ProfileReview;
  identityVerified: boolean;
}) {
  const reviewProfile = useReviewRealtorProfile(realtorId);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { status } = review;
  const canApprove = status === "pending" || status === "rejected";
  const canReject = status === "pending" || status === "approved";

  async function onApprove() {
    try {
      const res = await reviewProfile.mutateAsync({ decision: "approve" });
      toast.success(res.message ?? "Profile approved.");
      setApproving(false);
    } catch (err) {
      toast.error(apiMessage(err));
    }
  }

  async function onReject(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = reason.trim();

    if (!trimmed) return setError("Tell the realtor what to change.");

    try {
      const res = await reviewProfile.mutateAsync({ decision: "reject", reason: trimmed });
      toast.success(res.message ?? "Profile sent back.");
      setRejecting(false);
      setReason("");
    } catch (err) {
      setError(apiMessage(err));
    }
  }

  return (
    <Panel title="Profile review">
      <div className="flex items-start justify-between gap-4 max-sm:flex-col">
        <div className="min-w-0 space-y-2">
          <ReviewChip status={status} />
          <p className="max-w-xl text-sm leading-relaxed text-muted">{SUMMARY[status]}</p>
          <p className="text-xs text-faint">
            {[
              // A profile that fell back to incomplete keeps its old date; it is not submitted now.
              status !== "incomplete" && review.submittedAt && `Submitted ${formatDate(review.submittedAt)}`,
              review.reviewedAt && `Last reviewed ${formatDate(review.reviewedAt)}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        {(canApprove || canReject) && (
          <div className="flex shrink-0 gap-2.5 max-sm:w-full">
            {canReject && (
              <Button
                variant="outline"
                className="text-rose-500 hover:bg-rose-500/10 max-sm:flex-1"
                disabled={reviewProfile.isPending}
                onClick={() => {
                  setError(null);
                  setRejecting(true);
                }}
              >
                <Undo2 className="size-4" aria-hidden />
                Send back
              </Button>
            )}
            {canApprove && (
              <Button
                variant="brand"
                className="max-sm:flex-1"
                disabled={reviewProfile.isPending}
                onClick={() => setApproving(true)}
              >
                <CircleCheck className="size-4" aria-hidden />
                Approve
              </Button>
            )}
          </div>
        )}
      </div>

      {status === "rejected" && review.reason && (
        <div className="mt-4 rounded-xl border border-rose-500/25 bg-rose-500/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-rose-500">
            Reason given
          </p>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink">{review.reason}</p>
        </div>
      )}

      {canApprove && !identityVerified && (
        <p className="mt-4 text-xs text-muted">
          Their identity is not verified yet. Approving clears the profile, but it only goes public
          and opens listing once identity is verified too.
        </p>
      )}

      <ConfirmDialog
        open={approving}
        onOpenChange={setApproving}
        title={`Approve ${name}'s profile?`}
        description="Their profile goes public and they can list properties, provided their identity is verified. They get an email to say so."
        confirmLabel="Approve"
        pending={reviewProfile.isPending}
        onConfirm={onApprove}
      />

      <Dialog open={rejecting} onOpenChange={setRejecting}>
        <DialogContent>
          <DialogTitle>Send back {name}'s profile</DialogTitle>
          <DialogDescription>
            Tell them what to change. They see this on their account and in an email, and the
            profile stays hidden until you approve it again.
          </DialogDescription>
          <form onSubmit={onReject} className="mt-5 space-y-4">
            <div>
              <label htmlFor="review-reason" className="mb-1.5 block text-sm font-medium text-ink">
                What should they change?
              </label>
              <textarea
                id="review-reason"
                rows={5}
                maxLength={REASON_MAX}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setError(null);
                }}
                placeholder="For example: use a clear photo of your face, not a logo."
                aria-invalid={!!error}
                className={cn(
                  "w-full resize-none rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink placeholder:text-faint focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
                  error && "border-rose-400 focus-visible:ring-rose-400/25",
                )}
              />
              <div className="mt-1 flex items-center justify-between gap-3">
                <span className="text-xs text-rose-500">{error}</span>
                <span className="text-xs tabular-nums text-faint">
                  {reason.length}/{REASON_MAX}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2.5">
              <Button type="button" variant="outline" onClick={() => setRejecting(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-rose-500 text-white hover:bg-rose-600"
                disabled={reviewProfile.isPending}
              >
                {reviewProfile.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Undo2 className="size-4" aria-hidden />
                )}
                Send back
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
