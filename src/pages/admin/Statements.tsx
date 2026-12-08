import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  ChevronRight,
  ReceiptText,
  Search,
  UsersRound,
} from "lucide-react";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Pager } from "@/components/dashboard/Pager";
import { StatementView } from "@/components/statement/StatementView";
import { Input } from "@/components/ui/Input";
import { Reveal } from "@/components/ui/Reveal";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { apiMessage } from "@/lib/api";
import {
  DIRECTORY_QUERY,
  useAdminUser,
  useAdminUsers,
  type DirectoryQuery,
} from "@/lib/adminUsers";
import { cn } from "@/lib/cn";
import { displayName } from "@/lib/format";

const REALTOR_QUERY: DirectoryQuery = { ...DIRECTORY_QUERY, role: "realtor" };

/** Pick a realtor to read their statement. */
export function AdminStatements() {
  const [query, setQuery] = useState(REALTOR_QUERY);
  const [typed, setTyped] = useState("");

  useEffect(() => {
    const timer = setTimeout(
      () =>
        setQuery((prev) =>
          prev.q === typed.trim()
            ? prev
            : { ...prev, q: typed.trim(), page: 1 },
        ),
      300,
    );
    return () => clearTimeout(timer);
  }, [typed]);

  const { data, isPending, isError, error, isPlaceholderData } =
    useAdminUsers(query);

  return (
    <div className="space-y-8">
      <Reveal>
        <PageHeader
          title="Statements"
          subtitle="Find a realtor to see every payment they made and the reward each one earned them."
        />
      </Reveal>

      <Reveal y={16}>
        <div className="relative max-w-xl">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-faint"
            aria-hidden
          />
          <Input
            type="search"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Search realtors by name or email…"
            aria-label="Search realtors"
            className="h-11 pl-11"
          />
        </div>
      </Reveal>

      {isError ? (
        <EmptyState
          icon={UsersRound}
          title="Could not load realtors"
          message={apiMessage(error)}
        />
      ) : isPending ? (
        <div className="h-72 animate-pulse rounded-2xl border border-line bg-surface" />
      ) : data.users.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title={query.q ? "No realtor matches" : "No realtors yet"}
          message={
            query.q
              ? "Try another name or email."
              : "Realtors show here once they register."
          }
        />
      ) : (
        <Reveal y={16}>
          <div
            className={cn(
              "space-y-4 transition-opacity",
              isPlaceholderData && "opacity-60",
            )}
          >
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {data.users.map((user) => {
                const name = displayName(user.fullname);
                return (
                  <li key={user.id}>
                    <Link
                      to={`/admin/statements/${user.id}`}
                      className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-2/60"
                    >
                      <UserAvatar
                        name={name}
                        avatar={user.avatar}
                        className="size-10 shrink-0 rounded-full text-sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ink">{name}</p>
                        <p className="truncate text-sm text-muted">
                          {user.email}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-brand max-sm:hidden">
                        <ReceiptText className="size-4" aria-hidden />
                        View statement
                      </span>
                      <ChevronRight
                        className="size-4 shrink-0 text-faint"
                        aria-hidden
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
            {data.pages > 1 && (
              <Pager
                page={query.page}
                pages={data.pages}
                busy={isPlaceholderData}
                onPage={(page) => setQuery((prev) => ({ ...prev, page }))}
              />
            )}
          </div>
        </Reveal>
      )}
    </div>
  );
}

/** One realtor's statement as they see it on their dashboard, read by an admin. */
export function AdminRealtorStatement() {
  const { id = "" } = useParams();
  const { data, isPending, isError, error } = useAdminUser(id);

  const realtor = data?.user.role === "realtor" ? data.user : null;
  const name = realtor ? displayName(realtor.fullname) : "";

  return (
    <div className="space-y-8">
      <Link
        to="/admin/statements"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Change realtor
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
