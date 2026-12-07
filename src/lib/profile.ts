import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "./api";
import { ME_KEY, type AuthUser } from "./auth";

/** Every realtor carries one title; there is no job title field to edit. */
export const REALTOR_TITLE = "Realtor";

// Mirrors REGIONS in server/src/models/profile.model.ts.
export const REGIONS: { value: string; label: string }[] = [
  { value: "Nationwide", label: "Anywhere in Nigeria" },
  { value: "North Central", label: "North Central" },
  { value: "North East", label: "North East" },
  { value: "North West", label: "North West" },
  { value: "South East", label: "South East" },
  { value: "South South", label: "South South" },
  { value: "South West", label: "South West" },
];

/** A zone shown by its label. A free-text region saved before the zones were fixed shows as is. */
export const regionLabel = (region: string): string =>
  REGIONS.find((r) => r.value === region)?.label ?? region;
import { IDENTITY_KEY } from "./identity";

export type Gender = "Female" | "Male" | "Other" | "Prefer not to say";
export type AvailabilityStatus = "Available" | "Busy" | "Away";
export type ContactMeans = "Phone" | "WhatsApp" | "Email" | "Phone & WhatsApp";

/** The admin review a realtor profile goes through before it is public or may list. */
export type ReviewStatus = "incomplete" | "pending" | "approved" | "rejected";

export interface ProfileReview {
  status: ReviewStatus;
  /** Why it was sent back. Empty unless rejected. */
  reason: string;
  submittedAt?: string;
  reviewedAt?: string;
}

export interface Profile {
  id: string;
  firstName: string;
  lastName: string;
  middleName: string;
  bio: string;
  gender?: Gender;
  // ISO from the server; sent back as "YYYY-MM-DD".
  dateOfBirth?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  whatsapp: string;
  agencyName: string;
  agencyAddress: string;
  region: string;
  specialization: string[];
  availabilityStatus: AvailabilityStatus;
  contactMeans: ContactMeans;
  socials: { instagram: string; linkedin: string; facebook: string; x: string };
  certified: boolean;
  review: ProfileReview;
  preferredCity: string;
  propertyCategories: string[];
  propertyInterests: string[];
  createdAt: string;
  updatedAt: string;
}

/** Every field optional: each panel of the account page saves only its own section. */
export type ProfileUpdate = Partial<
  Omit<Profile, "id" | "certified" | "review" | "createdAt" | "updatedAt"> & { phone: string }
>;

/**
 * Whether this realtor may list a property yet, and what is still missing if not.
 * The server owns the rule (see listingEligibility in profile.service.ts) and sends
 * the answer, so the console never re-derives it from the fields it renders.
 * Absent for a seeker or an admin, neither of whom can list at all.
 */
export interface ListingEligibility {
  ready: boolean;
  missing: string[];
}

interface AccountData {
  user: AuthUser;
  profile: Profile;
  listing?: ListingEligibility;
}

interface ProfileResponse {
  status: string;
  message?: string;
  data: AccountData;
}

interface UserResponse {
  status: string;
  message?: string;
  data: { user: AuthUser };
}

export const PROFILE_KEY = ["profile"];

// Mirrors the cap in server/src/services/upload.service.ts.
export const AVATAR_MAX_MB = 2;

/** Rejects a file before it goes over the wire. Null means it is fine. */
export function avatarError(file: File): string | null {
  if (!file.type.startsWith("image/"))
    return "Upload an image file (JPG, PNG or WebP).";

  if (file.size > AVATAR_MAX_MB * 1024 * 1024)
    return `Image must be ${AVATAR_MAX_MB}MB or smaller.`;

  return null;
}

/** The server stores slugs; these are the labels the seeker picks from. */
export const PROPERTY_INTERESTS = [
  { slug: "apartment", label: "Apartment" },
  { slug: "duplex", label: "Duplex" },
  { slug: "terrace", label: "Terrace" },
  { slug: "bungalow", label: "Bungalow" },
  { slug: "penthouse", label: "Penthouse" },
  { slug: "land", label: "Land" },
];

const accountQuery = {
  queryKey: PROFILE_KEY,
  queryFn: async (): Promise<AccountData> => {
    const res = await api.get<ProfileResponse>("/profile/me");
    return res.data.data;
  },
  staleTime: 5 * 60 * 1000,
};

export function useProfile() {
  return useQuery({ ...accountQuery, select: (data: AccountData) => data.profile });
}

/** One query, two readers: the account form and the listing gate share a cache entry. */
export function useListingEligibility() {
  return useQuery({ ...accountQuery, select: (data: AccountData) => data.listing });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: ProfileUpdate) => {
      const res = await api.patch<ProfileResponse>("/profile/me", values);
      return res.data.data;
    },
    // A name or phone change lands on the user, which the sidebar and topbar read.
    // The whole envelope is cached, not just the profile: a saved phone or city can
    // flip the listing gate, and the reply already carries the new verdict.
    onSuccess: (data) => {
      queryClient.setQueryData(ME_KEY, data.user);
      queryClient.setQueryData(PROFILE_KEY, data);
      // Completing the profile is what opens identity verification.
      void queryClient.invalidateQueries({ queryKey: IDENTITY_KEY });
    },
  });
}

export function useUploadAvatar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append("avatar", file);

      const res = await api.post<UserResponse>("/profile/me/avatar", body);
      return res.data.data.user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(ME_KEY, user);
      // The photo is reviewed content: changing it can send the profile back for review.
      void queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
    },
  });
}

export function useRemoveAvatar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await api.delete<UserResponse>("/profile/me/avatar");
      return res.data.data.user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(ME_KEY, user);
      // The photo is reviewed content: changing it can send the profile back for review.
      void queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
    },
  });
}
