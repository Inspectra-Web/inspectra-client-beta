import { useState } from "react";
import { Loader2, UserCheck } from "lucide-react";

import type { Referral } from "@/lib/course";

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
