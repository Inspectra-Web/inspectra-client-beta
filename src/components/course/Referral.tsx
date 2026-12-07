import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { Loader2, UserCheck } from "lucide-react";

import { apiStatus } from "@/lib/api";
import {
  forgetReferralCode,
  referralCodeFrom,
  rememberReferralCode,
  useReferrer,
} from "@/lib/course";

export interface Referral {
  /** The code to send with the checkout; empty when there is none or it does not work. */
  code: string;
  /** Set once the code is confirmed. */
  firstName: string | null;
  checking: boolean;
  broken: boolean;
  /** Where the code came from, so a bad one is explained in the right place. */
  typed: boolean;
  /** A code the buyer typed in. */
  apply: (code: string) => void;
  /** Drops the referral: the buyer removed it, or the checkout turned it down. */
  drop: () => void;
}

/**
 * The referral this visitor arrived with, from a link or typed in. A code the server says
 * does not work is dropped and said so; one it could not check yet is still sent, and the
 * checkout checks it again.
 */
export function useReferral(): Referral {
  const { search } = useLocation();
  const [code, setCode] = useState(() => referralCodeFrom(search));
  const [typed, setTyped] = useState(false);
  const referrer = useReferrer(code);

  const status = referrer.isError ? apiStatus(referrer.error) : undefined;
  const broken = code !== "" && (status === 400 || status === 422);

  useEffect(() => {
    if (broken) forgetReferralCode();
  }, [broken]);

  return {
    code: broken ? "" : code,
    firstName: referrer.data ?? null,
    checking: code !== "" && referrer.isFetching,
    broken,
    typed,
    apply: (next) => {
      const clean = next.trim().toUpperCase();
      if (!clean) return;
      rememberReferralCode(clean);
      setTyped(true);
      setCode(clean);
    },
    drop: () => {
      forgetReferralCode();
      setCode("");
    },
  };
}

/** A refusal that names the referral link means the link went bad: pay without it. */
export const referralRefused = (message: string) => /referral link/i.test(message);

export function ReferralNote({ referral }: { referral: Referral }) {
  if (referral.firstName)
    return (
      <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-brand/25 bg-brand/8 px-4 py-3 text-sm text-ink">
        <UserCheck className="size-4 shrink-0 text-brand-ink" aria-hidden />
        <span className="min-w-0 flex-1">
          Referred by <span className="font-semibold capitalize">{referral.firstName}</span>
          <span className="mt-0.5 block text-xs text-muted">
            Code <span className="font-semibold tracking-[0.12em] text-ink">{referral.code}</span>
          </span>
        </span>
        <button
          type="button"
          onClick={referral.drop}
          className="shrink-0 text-xs font-semibold text-muted hover:text-ink hover:underline"
        >
          Remove
        </button>
      </div>
    );

  return (
    <>
      {referral.broken && !referral.typed && (
        <p className="mt-6 rounded-2xl border border-line bg-surface-2/50 px-4 py-3 text-sm text-muted">
          This referral link does not work. You can still join, just without a referrer.
        </p>
      )}
      <ReferralCodeEntry referral={referral} />
    </>
  );
}

/** For a buyer given a code rather than a link. Closed until asked for, so it stays out of the way. */
function ReferralCodeEntry({ referral }: { referral: Referral }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-6 text-sm font-semibold text-brand-ink hover:underline"
      >
        Have a referral code?
      </button>
    );

  return (
    <form
      className="mt-6"
      onSubmit={(event) => {
        event.preventDefault();
        referral.apply(value);
      }}
    >
      <label htmlFor="referral-code" className="text-sm font-medium text-ink">
        Referral code
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="referral-code"
          value={value}
          onChange={(event) => setValue(event.target.value.toUpperCase())}
          maxLength={8}
          autoComplete="off"
          spellCheck={false}
          placeholder="e.g. A6S3T56V"
          aria-invalid={referral.typed && referral.broken}
          className="h-11 min-w-0 flex-1 rounded-full border border-line bg-bg px-4 text-sm tracking-[0.12em] text-ink outline-none placeholder:tracking-normal placeholder:text-faint focus:border-brand"
        />
        <button
          type="submit"
          disabled={!value.trim() || referral.checking}
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-bg transition-opacity disabled:opacity-50"
        >
          {referral.checking ? <Loader2 className="size-4 animate-spin" aria-hidden /> : "Apply"}
        </button>
      </div>
      {referral.typed && referral.broken && (
        <p role="alert" className="mt-2 text-sm text-muted">
          That code does not work. Check it with the realtor who gave it to you, or join without one.
        </p>
      )}
    </form>
  );
}
