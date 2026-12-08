import { Link, useParams } from "react-router";
import { ArrowLeft, UsersRound } from "lucide-react";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatementView } from "@/components/statement/StatementView";
import { Reveal } from "@/components/ui/Reveal";
import { apiMessage } from "@/lib/api";
import { useAdminUser } from "@/lib/adminUsers";
import { displayName } from "@/lib/format";

/** One realtor's statement as they see it on their dashboard, read by an admin. */
export function AdminRealtorStatement() {
  const { id = "" } = useParams();
  const { data, isPending, isError, error } = useAdminUser(id);

  const realtor = data?.user.role === "realtor" ? data.user : null;
  const name = realtor ? displayName(realtor.fullname) : "";

  return (
    <div className="space-y-8">
      <Link
        to={realtor ? `/admin/realtors/${id}` : "/admin/realtors"}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {realtor ? `Back to ${name}` : "Back to realtors"}
      </Link>

      {isPending ? (
        <div className="h-72 animate-pulse rounded-2xl border border-line bg-surface" />
      ) : isError || !realtor ? (
        <EmptyState
          icon={UsersRound}
          title="Realtor not found"
          message={
            isError
              ? apiMessage(error, "That realtor could not be loaded.")
              : "That account exists, but it is not a realtor."
          }
        />
      ) : (
        <>
          <Reveal>
            <PageHeader
              title={`${name}'s statement`}
              subtitle="Every payment this realtor made on INSPECTRA, and the reward each one earned them."
            />
          </Reveal>
          <StatementView realtorId={id} />
        </>
      )}
    </div>
  );
}
