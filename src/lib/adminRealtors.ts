import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "./api";
import type { AuthStatus } from "./auth";
import { ADMIN_USERS_KEY, type UserDetail } from "./adminUsers";
import type { Profile, ReviewStatus } from "./profile";

/** A realtor row: the account, plus the agency and the two trust flags. */
export interface AdminRealtor {
  id: string;
  /** Stored lowercased by the API. Run it through displayName() to render. */
  fullname: string;
  email: string;
  status: AuthStatus;
  avatar: string;
  city: string;
  agencyName: string;
  /** Profile.certified: the paid, exam-based enablement programme. */
  certified: boolean;
  /** Identity.verified: NIN or BVN face-matched against the person. */
  identityVerified: boolean;
  /** Profile.review.status: only an approved profile is public or may list. */
  reviewStatus: ReviewStatus;
  createdAt: string;
}

/** Counted before the status, certified and identity filters, so choosing a segment
 *  cannot zero the others. The two trust axes are separate on purpose: `certified` is
 *  the paid exam, `identityVerified` is the NIN and BVN check. */
export interface RealtorCounts {
  all: number;
  certified: number;
  identityVerified: number;
  active: number;
  suspended: number;
  pending: number;
}

export interface RealtorDirectory {
  realtors: AdminRealtor[];
  counts: RealtorCounts;
  /** Per review status, counted before every filter like the counts above. */
  reviews: Record<ReviewStatus, number>;
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface RealtorQuery {
  q: string;
  certified: "all" | "yes" | "no";
  identity: "all" | "verified" | "unverified";
  status: AuthStatus | "all";
  review: ReviewStatus | "all";
  page: number;
}

interface RealtorResponse {
  status: string;
  data: RealtorDirectory;
}

export const ADMIN_REALTORS_KEY = ["admin", "realtors"];

/** The resting query the directory opens on, read by the Overview too. React Query
 *  hashes keys structurally, so an inline literal of the same shape already shared the
 *  entry: the constant is what stops the two drifting apart later. */
export const REALTORS_QUERY: RealtorQuery = {
  q: "",
  certified: "all",
  identity: "all",
  status: "all",
  review: "all",
  page: 1,
};

// Mirrors the default in server/src/validators/admin.validator.ts.
export const PAGE_SIZE = 20;

export function useAdminRealtors(query: RealtorQuery) {
  return useQuery({
    queryKey: [...ADMIN_REALTORS_KEY, query],
    queryFn: async () => {
      const res = await api.get<RealtorResponse>("/admin/realtors", {
        params: { ...query, limit: PAGE_SIZE },
      });
      return res.data.data;
    },
    placeholderData: keepPreviousData,
  });
}

export const REVIEW_LABELS: Record<ReviewStatus, string> = {
  incomplete: "Incomplete",
  pending: "Pending review",
  approved: "Approved",
  rejected: "Changes requested",
};

export type ProfileVerdict = { decision: "approve" } | { decision: "reject"; reason: string };

interface VerdictResponse {
  status: string;
  message?: string;
  data: { profile: Profile };
}

/** Approve a realtor profile, or send it back with a reason. */
export function useReviewRealtorProfile(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (verdict: ProfileVerdict) => {
      const res = await api.patch<VerdictResponse>(`/admin/realtors/${id}/review`, verdict);
      return res.data;
    },
    onSuccess: ({ data }) => {
      queryClient.setQueryData<UserDetail>([...ADMIN_USERS_KEY, id], (prev) =>
        prev ? { ...prev, profile: data.profile } : prev,
      );
      // The directory rows, its counts and the sidebar pill all move with it.
      void queryClient.invalidateQueries({ queryKey: ADMIN_REALTORS_KEY });
    },
  });
}
