import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "react-toastify";
import { ArrowLeft, Check, CircleAlert, ExternalLink, Fuel, TriangleAlert } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TokenValue } from "@/components/realtor/TokenValue";
import { apiMessage } from "@/lib/api";
import {
  formatTokenAmount,
  fromUnits,
  isBscAddress,
  isTokenAmount,
  toUnits,
  useSendTokens,
  useTransferFee,
  type TokenBalance,
  type WalletTransfer,
} from "@/lib/wallet";
import { cn } from "@/lib/cn";

interface SendTokensDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  balance: TokenBalance;
  /** The native coin, which pays the network fee. */
  gas: TokenBalance | undefined;
  ownAddress: string;
}

export function SendTokensDialog({ open, onOpenChange, ...props }: SendTokensDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel="Close send">
        {/* Radix unmounts the content on close, so every open starts a fresh send. */}
        <SendTokens {...props} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function useDebounced<T>(value: T, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

type Step = "form" | "review" | "done";

function SendTokens({
  balance,
  gas,
  ownAddress,
  onClose,
}: Omit<SendTokensDialogProps, "open" | "onOpenChange"> & { onClose: () => void }) {
  const [requestKey] = useState(() => crypto.randomUUID());
  const [step, setStep] = useState<Step>("form");
  const [address, setAddress] = useState("");
  const [addressLeft, setAddressLeft] = useState(false);
  const [amount, setAmount] = useState("");
  const [maxed, setMaxed] = useState(false);
  const [sent, setSent] = useState<WalletTransfer | null>(null);

  const send = useSendTokens();
  const { symbol, decimals } = balance;
  const sendsGas = balance.standard === "native";

  const trimmedAddress = address.trim();
  const balanceUnits = toUnits(balance.amount, decimals);
  const amountUnits = isTokenAmount(amount) ? toUnits(amount, decimals) : null;
  const fractionDigits = amount.split(".")[1]?.length ?? 0;

  // A half-typed address is not wrong yet: judge it once the field is left or long enough.
  const addressError = !trimmedAddress || (!addressLeft && trimmedAddress.length < 42)
    ? null
    : !isBscAddress(trimmedAddress)
      ? "Enter a BNB Smart Chain address. It starts with 0x and is 42 characters long."
      : trimmedAddress.toLowerCase() === ownAddress.toLowerCase()
        ? "This is your own wallet address."
        : null;

  const amountError = !amount
    ? null
    : !isTokenAmount(amount)
      ? "Enter the amount in numbers, for example 25 or 0.5."
      : fractionDigits > decimals
        ? `${symbol} goes to ${decimals} decimal places at most.`
        : amountUnits === 0n
          ? "Enter an amount above zero."
          : amountUnits! > balanceUnits
            ? `You have ${formatTokenAmount(balance.amount)} ${symbol}.`
            : null;

  const ready = !!trimmedAddress && !!amount && !addressError && !amountError;
  const request = useDebounced({ symbol, amount, destinationAddress: trimmedAddress });
  const settled =
    request.amount === amount && request.destinationAddress === trimmedAddress && request.symbol === symbol;
  const fee = useTransferFee(request, ready && settled);

  const feeUnits = fee.data ? toUnits(fee.data.fee, gas?.decimals ?? 18) : null;

  // Max on the gas coin leaves the fee behind, so it settles once the fee is known.
  useEffect(() => {
    if (!maxed || !sendsGas || feeUnits === null) return;
    const rest = balanceUnits - feeUnits;
    setAmount(rest > 0n ? fromUnits(rest, decimals) : "0");
  }, [maxed, sendsGas, feeUnits, balanceUnits, decimals]);

  const fillMax = () => {
    setMaxed(true);
    setAmount(fromUnits(balanceUnits, decimals));
  };

  // The fee is shown for information: Planbok settles it, so a send never waits on it.
  const canReview = ready && settled;

  const review = (event: FormEvent) => {
    event.preventDefault();
    if (canReview) setStep("review");
  };

  const confirm = () =>
    send.mutate(
      { requestKey, symbol, amount, destinationAddress: trimmedAddress },
      {
        onSuccess: (transfer) => {
          setSent(transfer);
          setStep("done");
        },
        onError: (error) => toast.error(apiMessage(error, `We could not send your ${symbol}. Try again.`)),
      },
    );

  if (step === "done" && sent) return <Sent transfer={sent} onClose={onClose} />;

  if (step === "review")
    return (
      <div key="review">
        <DialogTitle>Check and send</DialogTitle>
        <DialogDescription>Transfers on the blockchain cannot be reversed.</DialogDescription>

        <dl className="mt-6 divide-y divide-line rounded-xl border border-line">
          <div className="p-4">
            <dt className="text-sm text-muted">You send</dt>
            <dd className="display mt-1 text-2xl tabular-nums text-ink">
              {formatTokenAmount(amount)} {symbol}
            </dd>
            <TokenValue amount={amount} symbol={symbol} className="mt-0.5" />
          </div>
          <div className="p-4">
            <dt className="text-sm text-muted">To</dt>
            <dd className="mt-1 break-all font-medium tabular-nums text-ink">{trimmedAddress}</dd>
          </div>
          {fee.data && (
            <div className="flex items-baseline justify-between gap-4 p-4">
              <dt className="text-sm text-muted">Network fee</dt>
              <dd className="text-right text-sm tabular-nums text-ink">
                About {formatTokenAmount(fee.data.fee)} {fee.data.symbol}
              </dd>
            </div>
          )}
        </dl>

        <p className="mt-4 flex items-start gap-3 rounded-xl bg-gold/10 p-4 text-sm text-ink">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
          Check the address matches the one you were given. Tokens sent to the wrong address cannot be
          recovered.
        </p>

        <div className="mt-6 flex items-center justify-between gap-3 max-sm:flex-col-reverse max-sm:items-stretch">
          <Button type="button" variant="ghost" onClick={() => setStep("form")} disabled={send.isPending}>
            <ArrowLeft className="size-4" aria-hidden /> Back
          </Button>
          <Button type="button" variant="brand" onClick={confirm} disabled={send.isPending}>
            {send.isPending ? "Sending..." : `Send ${symbol}`}
          </Button>
        </div>
      </div>
    );

  return (
    <form key="form" onSubmit={review} noValidate>
      <DialogTitle>Send {symbol}</DialogTitle>
      <DialogDescription>
        To another wallet on BNB Smart Chain. You have {formatTokenAmount(balance.amount)} {symbol}.
      </DialogDescription>

      <div className="mt-6 space-y-5">
        <Field label="Recipient address" htmlFor="send-address" error={addressError}>
          <Input
            id="send-address"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            onBlur={() => setAddressLeft(true)}
            placeholder="0x..."
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!!addressError}
            className={cn("tabular-nums", addressError && "border-rose-500")}
          />
        </Field>

        <Field label="Amount" htmlFor="send-amount" error={amountError}>
          <div className="relative">
            <Input
              id="send-amount"
              value={amount}
              onChange={(event) => {
                setMaxed(false);
                setAmount(event.target.value.replace(/,/g, "").trim());
              }}
              inputMode="decimal"
              placeholder="0"
              autoComplete="off"
              aria-invalid={!!amountError}
              className={cn("pr-28 tabular-nums", amountError && "border-rose-500")}
            />
            <span className="absolute inset-y-0 right-2 flex items-center gap-2">
              <span className="text-sm font-medium text-muted">{symbol}</span>
              <button
                type="button"
                onClick={fillMax}
                className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand/20"
              >
                Max
              </button>
            </span>
          </div>
          {amount && !amountError && <TokenValue amount={amount} symbol={symbol} className="mt-1.5 px-4" />}
        </Field>

        <FeeLine
          ready={ready}
          loading={ready && (!settled || fee.isFetching) && !fee.data}
          error={fee.isError ? apiMessage(fee.error, "The network fee is not available right now.") : null}
          fee={fee.data}
        />
      </div>

      <div className="mt-7 flex justify-end">
        <Button type="submit" variant="brand" disabled={!canReview} className="max-sm:w-full">
          Review
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error: string | null;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 flex items-start gap-1.5 px-4 text-sm text-rose-500" role="alert">
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

function FeeLine({
  ready,
  loading,
  error,
  fee,
}: {
  ready: boolean;
  loading: boolean;
  error: string | null;
  fee: { fee: string; symbol: string } | undefined;
}) {
  const message = !ready
    ? "The network fee shows once the address and amount are filled in."
    : error
      ? error
      : loading || !fee
        ? "Checking the network fee..."
        : `Network fee: about ${formatTokenAmount(fee.fee)} ${fee.symbol}`;

  return (
    <div className="rounded-xl border border-line bg-surface-2/50 p-4 text-sm">
      <p className="flex items-start gap-2.5 text-muted">
        <Fuel className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span className={cn(loading && "animate-pulse")}>{message}</span>
      </p>
    </div>
  );
}

function Sent({ transfer, onClose }: { transfer: WalletTransfer; onClose: () => void }) {
  const failed = transfer.status === "failed";
  const amount = `${formatTokenAmount(transfer.amount)} ${transfer.symbol}`;

  return (
    <div key="done" className="text-center">
      <span
        className={cn(
          "mx-auto grid size-14 place-items-center rounded-full",
          failed ? "bg-rose-500/10 text-rose-500" : "bg-verified/10 text-verified",
        )}
      >
        {failed ? <CircleAlert className="size-7" aria-hidden /> : <Check className="size-7" aria-hidden />}
      </span>
      <DialogTitle className="mt-5 pr-0">{failed ? "Your transfer did not go through" : `${amount} is on its way`}</DialogTitle>
      <DialogDescription className="mx-auto max-w-sm">
        {failed
          ? `Your ${transfer.symbol} was not sent. Try again in a few minutes.`
          : transfer.status === "sent"
            ? "It has arrived in the other wallet."
            : "It usually arrives within a few minutes. You can follow it under Recent transfers."}
      </DialogDescription>

      {transfer.explorerUrl && (
        <a
          href={transfer.explorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        >
          View the transaction <ExternalLink className="size-3.5" aria-hidden />
        </a>
      )}

      <Button type="button" variant="primary" onClick={onClose} className="mt-7 w-full">
        Done
      </Button>
    </div>
  );
}
