import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "./api";
import {
  PAYMENTS_KEY,
  type Cadence,
  type PaymentStatus,
  type Tier,
} from "./subscription";

/**
 * The realtor's statement: every plan payment, their own course payment, and the referral
 * rewards other realtors' course payments earned them, newest first. Keyed under the
 * payments key, so whatever refreshes the receipts refreshes this too.
 */

/** Where a reward is, as the realtor sees it. Every money hop before the purchase is one
 *  step; `delayed` is a reward an admin has to settle. */
export type RewardStage = "preparing" | "buying" | "delivered" | "delayed";

export interface StatementReward {
  stage: RewardStage;
  /** Decimal LBT, known once the purchase is quoted. */
  tokens: string | null;
  symbol: string;
  explorerUrl: string | null;
  deliveredAt: string | null;
}

interface Charge {
  id: string;
  date: string;
  amount: number;
  currency: string;
  /** Flutterwave's channel name, e.g. "card", "bank_transfer", "ussd". */
  channel: string;
  reference: string;
}

export interface PlanEntry extends Charge {
  type: "plan";
  status: Exclude<PaymentStatus, "pending">;
  cardLast4: string;
  tier?: Tier;
  cadence?: Cadence;
  reward: null;
}

export interface CourseEntry extends Charge {
  type: "course";
  status: "paid";
  /** Null for a course bought before rewards existed. */
  reward: StatementReward | null;
}

export interface ReferralEntry {
  id: string;
  type: "referral";
  date: string;
  /** First name only. */
  referredName: string;
  reward: StatementReward | null;
}

export type StatementEntry = PlanEntry | CourseEntry | ReferralEntry;

export type StatementType = StatementEntry["type"];
/** "on_its_way" is preparing and buying together, the one pill a realtor sees for both. */
export type StatementStateFilter =
  "paid" | "failed" | "on_its_way" | "delivered" | "delayed";

export interface StatementQuery {
  /** A reference, or the first name of the realtor a referral came from. */
  q: string;
  type: StatementType | "all";
  state: StatementStateFilter | "all";
  page: number;
}

export const EMPTY_STATEMENT_QUERY: StatementQuery = {
  q: "",
  type: "all",
  state: "all",
  page: 1,
};

export interface Statement {
  entries: StatementEntry[];
  /** Neither count moves with the type or state picked; a search narrows both. */
  counts: {
    types: Record<StatementType | "all", number>;
    states: Record<StatementStateFilter | "all", number>;
  };
  page: number;
  limit: number;
  total: number;
  pages: number;
  /** The whole statement, whatever is filtered or searched. */
  totals: {
    /** Naira actually paid. */
    paid: number;
    payments: number;
    tokensDelivered: string;
    /** Rewards preparing or buying. */
    onTheWay: number;
    symbol: string;
  };
}

interface StatementResponse {
  status: string;
  data: Statement;
}

export const STATEMENT_KEY = [...PAYMENTS_KEY, "statement"];

/** The realtor's own statement, or with `realtorId` an admin's view of that realtor's. */
export function useStatement(query: StatementQuery, realtorId?: string) {
  return useQuery({
    queryKey: [...STATEMENT_KEY, realtorId ?? "me", query],
    queryFn: async () => {
      const path = realtorId
        ? `/admin/realtors/${realtorId}/statement`
        : "/payments/me/statement";
      const res = await api.get<StatementResponse>(path, { params: query });
      return res.data.data;
    },
    placeholderData: keepPreviousData,
  });
}
