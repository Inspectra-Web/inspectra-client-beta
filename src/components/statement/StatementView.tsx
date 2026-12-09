import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  Check,
  Coins,
  ExternalLink,
  Gift,
  ReceiptText,
  Search,
} from "lucide-react";
import { Panel } from "@/components/dashboard/Panel";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  DataTable,
  rowCls,
  tdCls,
  thCls,
} from "@/components/dashboard/DataTable";
import { TokenValue } from "@/components/realtor/TokenValue";
import { Reveal } from "@/components/ui/Reveal";
import { Input } from "@/components/ui/Input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Pager } from "@/components/dashboard/Pager";
import { apiMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDate, formatPriceFull, formatTime } from "@/lib/format";
import { formatTokenAmount, tokenValue, useTokenPrices } from "@/lib/wallet";
import {
  EMPTY_STATEMENT_QUERY,
  useStatement,
  type RewardStage,
  type Statement,
  type StatementQuery,
  type StatementEntry,
  type StatementReward,
} from "@/lib/statement";

export type StatementViewer = "realtor" | "admin";

/** Everything that changes with who is reading: the realtor reads "your", an admin reads
 *  about the realtor. The admin's delayed note points at where it is settled. */
const COPY = {
  realtor: {
    loadError: "Could not load your statement",
    empty:
      "Your payments and rewards show here once you make your first payment.",
    walletCard: "Rewards in your wallet",
    landing: "They show in your wallet as soon as they land.",
    search: "Search your statement",
    joined: "joined with your code",
    inWallet: "In your wallet",
    preparing: "Preparing your reward",
    buying: "Buying your tokens",
    preparingNote:
      "Payments can take up to one business day to clear. Your reward is sent as soon as it does.",
    buyingNote: "Your tokens are being bought and sent to your wallet.",
    reward: "Your reward",
    amountPending: "The amount shows here once your tokens are bought.",
    delayed: "Your reward is delayed",
    delayedNote: "We are sorting it out and will update this page.",
  },
  admin: {
    loadError: "Could not load this statement",
    empty: "This realtor has no payments or rewards yet.",
    walletCard: "Rewards in their wallet",
    landing: "They show in the realtor's wallet as soon as they land.",
    search: "Search this statement",
    joined: "joined with their code",
    inWallet: "In their wallet",
    preparing: "Preparing the reward",
    buying: "Buying the tokens",
    preparingNote:
      "Payments can take up to one business day to clear. The reward is sent as soon as it does.",
    buyingNote: "The tokens are being bought and sent to the realtor's wallet.",
    reward: "Reward",
    amountPending: "The amount shows here once the tokens are bought.",
    delayed: "This reward is delayed",
    delayedNote: "It is settled from the Course enrollments page.",
  },
};

type Copy = (typeof COPY)["realtor"];

const CopyContext = createContext<Copy>(COPY.realtor);
const useCopy = () => useContext(CopyContext);

/**
 * A realtor's statement: summary cards, type tabs, a status filter, search, pages, and a
 * receipt with the reward tracker. The realtor's own with no `realtorId`; an admin's
 * view of one realtor with it.
 */
export function StatementView({ realtorId }: { realtorId?: string }) {
  const viewer: StatementViewer = realtorId ? "admin" : "realtor";
  const copy = COPY[viewer];
  const [query, setQuery] = useState<StatementQuery>(EMPTY_STATEMENT_QUERY);
  const [typed, setTyped] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Below xl a tapped row swaps the list for its receipt, and Back swaps it back.
  const [reading, setReading] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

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

  const { data, isPending, isError, error, isPlaceholderData } = useStatement(
    query,
    realtorId,
  );
  const { data: prices } = useTokenPrices();

  // Each swap lands where the reader expects: the receipt at its top, the list back at the
  // row they opened. Desktop shows both at once, so nothing moves there.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (window.matchMedia("(min-width: 1280px)").matches) return;
    if (reading)
      receiptRef.current?.scrollIntoView({
        block: "start",
        behavior: "instant",
      });
    else
      tableRef.current
        ?.querySelector('[aria-selected="true"]')
        ?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [reading]);

  const select = (id: string) => {
    setSelectedId(id);
    setReading(true);
  };

  const entries = data?.entries ?? [];
  const selected = entries.find((e) => e.id === selectedId) ?? entries[0];
  const filtered =
    query.q !== "" || query.type !== "all" || query.state !== "all";
  const empty =
    data &&
    data.totals.payments === 0 &&
    data.counts.types.all === 0 &&
    !filtered;

  return (
    <CopyContext.Provider value={copy}>
      {isError ? (
        <Reveal y={16}>
          <EmptyState
            icon={ReceiptText}
            title={copy.loadError}
            message={apiMessage(error)}
          />
        </Reveal>
      ) : isPending ? (
        <div className="h-72 animate-pulse rounded-2xl border border-line bg-surface" />
      ) : empty ? (
        <Reveal y={16}>
          <EmptyState
            icon={ReceiptText}
            title="Nothing here yet"
            message={copy.empty}
          />
        </Reveal>
      ) : (
        <>
          <Reveal y={16} className={cn(reading && "max-xl:hidden")}>
            <div className="grid grid-cols-3 gap-5 max-md:grid-cols-1">
              <StatCard
                icon={ReceiptText}
                label="Total paid"
                value={formatPriceFull(data.totals.paid)}
                hint={`${data.totals.payments} ${data.totals.payments === 1 ? "payment" : "payments"}`}
              />
              <StatCard
                icon={Coins}
                label={copy.walletCard}
                value={`${formatTokenAmount(data.totals.tokensDelivered)} ${data.totals.symbol}`}
                hint={
                  tokenValue(
                    data.totals.tokensDelivered,
                    data.totals.symbol,
                    prices,
                  ) ?? undefined
                }
              />
              <StatCard
                icon={Gift}
                label="Rewards on the way"
                value={data.totals.onTheWay}
                hint={data.totals.onTheWay ? copy.landing : undefined}
              />
            </div>
          </Reveal>

          <Reveal y={16} className={cn(reading && "max-xl:hidden")}>
            <Toolbar
              query={query}
              counts={data.counts}
              typed={typed}
              onType={setTyped}
              onChange={(next) =>
                setQuery((prev) => ({ ...prev, ...next, page: 1 }))
              }
            />
          </Reveal>

          {!selected ? (
            <Reveal y={16}>
              <EmptyState
                icon={ReceiptText}
                title="Nothing matches"
                message="No payment or reward matches that search or filter. Try another."
              />
            </Reveal>
          ) : (
            <Reveal y={16}>
              <div className="grid grid-cols-[minmax(0,1fr)_400px] items-start gap-6 max-xl:grid-cols-1">
                <div
                  ref={tableRef}
                  className={cn(
                    "min-w-0 space-y-4 transition-opacity",
                    isPlaceholderData && "opacity-60",
                    reading && "max-xl:hidden",
                  )}
                >
                  <EntriesTable
                    entries={entries}
                    selectedId={selected.id}
                    onSelect={select}
                  />
                  {data.pages > 1 && (
                    <Pager
                      page={query.page}
                      pages={data.pages}
                      busy={isPlaceholderData}
                      onPage={(page) => setQuery((prev) => ({ ...prev, page }))}
                    />
                  )}
                </div>
                <div
                  ref={receiptRef}
                  className={cn(
                    "min-w-0 scroll-mt-24 xl:sticky xl:top-24",
                    !reading && "max-xl:hidden",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setReading(false)}
                    className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink xl:hidden"
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                    Back to statement
                  </button>
                  <Receipt entry={selected} />
                </div>
              </div>
            </Reveal>
          )}

          {viewer === "realtor" && (
            <p className={cn("text-sm text-muted", reading && "max-xl:hidden")}>
              Rewards are paid as a digital asset valued in dollars. Its value
              can go up or down.
            </p>
          )}
        </>
      )}
    </CopyContext.Provider>
  );
}

const TYPE_TABS: { key: StatementQuery["type"]; label: string }[] = [
  { key: "all", label: "All" },
  { key: "plan", label: "Plans" },
  { key: "course", label: "Course" },
  { key: "referral", label: "Referrals" },
];

const STATE_OPTIONS: { key: StatementQuery["state"]; label: string }[] = [
  { key: "all", label: "Any status" },
  { key: "paid", label: "Paid" },
  { key: "failed", label: "Failed" },
  { key: "on_its_way", label: "On its way" },
  { key: "delivered", label: "" },
  { key: "delayed", label: "Delayed" },
];

function Toolbar({
  query,
  counts,
  typed,
  onType,
  onChange,
}: {
  query: StatementQuery;
  counts: Statement["counts"];
  typed: string;
  onType: (value: string) => void;
  onChange: (next: Partial<StatementQuery>) => void;
}) {
  const copy = useCopy();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="group"
        aria-label="Filter by type"
        className="no-scrollbar inline-flex items-center gap-1 rounded-full border border-line bg-surface-2/60 p-1 max-sm:w-full max-sm:overflow-x-auto"
      >
        {TYPE_TABS.map((tab) => {
          const active = query.type === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onChange({ type: tab.key })}
              aria-pressed={active}
              className={cn(
                "inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-surface text-ink shadow-sm ring-1 ring-line"
                  : "text-muted hover:text-ink",
              )}
            >
              {tab.label}
              <span
                className={cn(
                  "rounded-full px-1.5 text-xs tabular-nums",
                  active
                    ? "bg-brand/15 text-brand-ink"
                    : "bg-surface-2 text-faint",
                )}
              >
                {counts.types[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative min-w-56 flex-1 max-sm:min-w-full">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-faint"
          aria-hidden
        />
        <Input
          type="search"
          value={typed}
          onChange={(e) => onType(e.target.value)}
          placeholder="Search by reference or name…"
          aria-label={copy.search}
          className="h-10 pl-11"
        />
      </div>

      <Select
        value={query.state}
        onValueChange={(state) =>
          onChange({ state: state as StatementQuery["state"] })
        }
      >
        <SelectTrigger
          aria-label="Filter by status"
          className="w-48 max-sm:w-full"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATE_OPTIONS.map((option) => (
            <SelectItem key={option.key} value={option.key}>
              {option.key === "delivered" ? copy.inWallet : option.label} (
              {counts.states[option.key]})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const CHANNELS: Record<string, string> = {
  card: "Card",
  bank_transfer: "Bank transfer",
  banktransfer: "Bank transfer",
  account: "Bank account",
  ussd: "USSD",
  opay: "OPay",
};

const channelLabel = (channel: string) =>
  CHANNELS[channel] ??
  (channel
    ? channel.charAt(0).toUpperCase() + channel.slice(1)
    : "Not recorded");

const capitalize = (word: string) =>
  word.charAt(0).toUpperCase() + word.slice(1);

function entryTitle(entry: StatementEntry) {
  if (entry.type === "course") return "Realtor course";
  if (entry.type === "referral") return "Referral reward";
  return entry.tier ? `${capitalize(entry.tier)} plan` : "Plan payment";
}

function entryNote(entry: StatementEntry, copy: Copy) {
  if (entry.type === "referral")
    return `${entry.referredName || "A realtor"} ${copy.joined}`;
  const cadence =
    entry.type === "plan" && entry.cadence
      ? `${capitalize(entry.cadence)} · `
      : "";
  return `${cadence}${channelLabel(entry.channel)}`;
}

const PILLS: Record<
  RewardStage | "failed" | "paid",
  { label: string; className: string }
> = {
  paid: { label: "Paid", className: "bg-verified/10 text-verified" },
  failed: {
    label: "Failed",
    className: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  preparing: { label: "On its way", className: "bg-gold/10 text-gold" },
  buying: { label: "On its way", className: "bg-gold/10 text-gold" },
  delivered: {
    label: "",
    className: "bg-verified/10 text-verified",
  },
  delayed: {
    label: "Delayed",
    className: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
};

function Pill({
  status,
  className: extra,
}: {
  status: keyof typeof PILLS;
  className?: string;
}) {
  const copy = useCopy();
  const { label, className } = PILLS[status];
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        className,
        extra,
      )}
    >
      {status === "delivered" ? copy.inWallet : label}
    </span>
  );
}

/** A plan payment reads by its own status; anything with a reward reads by the reward. */
const entryStatus = (entry: StatementEntry) =>
  entry.type === "plan" ? entry.status : (entry.reward?.stage ?? "paid");

function EntriesTable({
  entries,
  selectedId,
  onSelect,
}: {
  entries: StatementEntry[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const copy = useCopy();

  return (
    <DataTable
      minWidthClass="sm:min-w-[480px]"
      head={
        <tr>
          <th className={thCls}>Date</th>
          <th className={thCls}>Description</th>
          <th className={cn(thCls, "text-right")}>Amount</th>
        </tr>
      }
    >
      {entries.map((entry) => (
        <tr
          key={entry.id}
          onClick={() => onSelect(entry.id)}
          aria-selected={entry.id === selectedId}
          className={cn(
            rowCls,
            entry.id === selectedId &&
              "bg-brand/5 shadow-[inset_3px_0_0_var(--color-brand)]",
          )}
        >
          <td className={cn(tdCls, "whitespace-nowrap")}>
            <p className="text-ink">{formatDate(entry.date)}</p>
            <p className="text-xs text-faint">{formatTime(entry.date)}</p>
          </td>
          <td className={tdCls}>
            <p className="font-medium text-ink">{entryTitle(entry)}</p>
            <p className="text-xs text-muted">{entryNote(entry, copy)}</p>
          </td>
          <td
            className={cn(tdCls, "whitespace-nowrap text-right tabular-nums")}
          >
            {entry.type === "referral" ? (
              <p className="text-muted">No charge</p>
            ) : (
              <p className="font-medium text-ink">
                {formatPriceFull(entry.amount)}
              </p>
            )}
            <Pill status={entryStatus(entry)} className="mt-1.5" />
          </td>
        </tr>
      ))}
    </DataTable>
  );
}

function Receipt({ entry }: { entry: StatementEntry }) {
  const copy = useCopy();

  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-faint">
            {entry.type === "referral" ? "Reward" : "Receipt"}
          </p>
          <h2 className="display mt-1 text-2xl text-ink">
            {entryTitle(entry)}
          </h2>
        </div>
        <Pill
          status={
            entry.type === "plan"
              ? entry.status
              : entry.type === "course"
                ? "paid"
                : entryStatus(entry)
          }
        />
      </div>

      <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
        {entry.type === "referral" ? (
          <>
            <Row label="From">
              {entry.referredName || "A realtor"} {copy.joined}
            </Row>
            <Row label="Date">{`${formatDate(entry.date)}, ${formatTime(entry.date)}`}</Row>
          </>
        ) : (
          <>
            <Row label="Amount">
              <span className="font-medium text-ink">
                {formatPriceFull(entry.amount)}
              </span>
            </Row>
            {entry.type === "plan" && entry.cadence && (
              <Row label="Billed">{capitalize(entry.cadence)}</Row>
            )}
            <Row
              label={
                entry.type === "plan" && entry.status === "failed"
                  ? "Tried with"
                  : "Paid with"
              }
            >
              {channelLabel(entry.channel)}
              {entry.type === "plan" &&
                entry.cardLast4 &&
                ` ending ${entry.cardLast4}`}
            </Row>
            <Row label="Date">{`${formatDate(entry.date)}, ${formatTime(entry.date)}`}</Row>
            <Row label="Reference">
              <span className="break-all tracking-wide">{entry.reference}</span>
            </Row>
          </>
        )}
      </dl>

      {entry.reward && (
        <RewardProgress
          reward={entry.reward}
          paidLabel={
            entry.type === "referral"
              ? `${entry.referredName || "They"} paid for the course`
              : "Payment received"
          }
          paidAt={entry.date}
        />
      )}
    </Panel>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-right text-ink">{children}</dd>
    </>
  );
}

const STEPS: { stage: RewardStage; title: keyof Copy; note?: keyof Copy }[] = [
  { stage: "preparing", title: "preparing", note: "preparingNote" },
  { stage: "buying", title: "buying", note: "buyingNote" },
  { stage: "delivered", title: "inWallet" },
];

const ORDER: Record<RewardStage, number> = {
  preparing: 0,
  buying: 1,
  delivered: 2,
  delayed: 0,
};

function RewardProgress({
  reward,
  paidLabel,
  paidAt,
}: {
  reward: StatementReward;
  paidLabel: string;
  paidAt: string;
}) {
  const copy = useCopy();
  const amount =
    reward.tokens && `${formatTokenAmount(reward.tokens)} ${reward.symbol}`;
  const current = ORDER[reward.stage];
  const delivered = reward.stage === "delivered";

  return (
    <>
      {(amount || reward.stage !== "delayed") && (
        <div className="mt-6 rounded-xl border border-brand/20 bg-brand/5 p-4">
          <p className="text-sm font-medium text-brand-ink">{copy.reward}</p>
          {amount ? (
            <p className="display mt-1 text-xl text-ink">{amount}</p>
          ) : (
            <p className="mt-1 text-sm text-muted">{copy.amountPending}</p>
          )}
          {reward.tokens && (
            <TokenValue
              amount={reward.tokens}
              symbol={reward.symbol}
              className="mt-0.5 text-sm"
            />
          )}
        </div>
      )}

      {reward.stage === "delayed" ? (
        <div className="mt-6 rounded-xl border border-line bg-surface-2/50 p-4">
          <p className="font-medium text-ink">{copy.delayed}</p>
          <p className="mt-1 text-sm text-muted">{copy.delayedNote}</p>
        </div>
      ) : (
        <ol className="mt-6" aria-label="Reward progress">
          <Step
            done
            title={paidLabel}
            note={`${formatDate(paidAt)}, ${formatTime(paidAt)}`}
          />
          {STEPS.map((step, i) => {
            const done = i < current || delivered;
            const active = i === current && !delivered;
            const note =
              step.stage === "delivered" && delivered && reward.deliveredAt
                ? `${formatDate(reward.deliveredAt)}, ${formatTime(reward.deliveredAt)}`
                : active
                  ? step.note && copy[step.note]
                  : undefined;
            return (
              <Step
                key={step.stage}
                done={done}
                active={active}
                title={copy[step.title]}
                note={note}
                last={i === STEPS.length - 1}
              />
            );
          })}
        </ol>
      )}

      {reward.explorerUrl && (
        <a
          href={reward.explorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        >
          View on the blockchain{" "}
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      )}
    </>
  );
}

function Step({
  title,
  note,
  done = false,
  active = false,
  last = false,
}: {
  title: string;
  note?: string;
  done?: boolean;
  active?: boolean;
  last?: boolean;
}) {
  return (
    <li className="relative grid grid-cols-[28px_minmax(0,1fr)] gap-3 pb-5 last:pb-0">
      {!last && (
        <span
          aria-hidden
          className={cn(
            "absolute top-8 bottom-1 left-[13px] w-0.5 rounded",
            done ? "bg-verified/40" : "bg-line",
          )}
        />
      )}
      <span
        className={cn(
          "grid size-7 place-items-center rounded-full",
          done && "bg-verified text-white",
          active && "border-2 border-gold bg-gold/10",
          !done && !active && "border-2 border-line",
        )}
      >
        {done ? (
          <Check className="size-3.5" strokeWidth={3} aria-hidden />
        ) : active ? (
          <span className="size-2 rounded-full bg-gold" />
        ) : null}
      </span>
      <div className="min-w-0 pt-1">
        <p
          className={cn(
            "text-sm font-medium",
            done || active ? "text-ink" : "text-muted",
          )}
        >
          {title}
        </p>
        {note && <p className="mt-0.5 text-sm text-muted">{note}</p>}
      </div>
    </li>
  );
}
