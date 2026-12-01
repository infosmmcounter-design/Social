import type { Category } from "@/lib/types";
import type { MsgKey } from "@/lib/i18n/messages";

/** MsgKey for one-line buyer-facing explanation per category board. */
export const CATEGORY_BLURB_KEYS: Record<Category, MsgKey> = {
  youtube: "cat.blurb.youtube",
  facebook: "cat.blurb.facebook",
  tiktok: "cat.blurb.tiktok",
  instagram: "cat.blurb.instagram",
  x: "cat.blurb.x",
  ai: "cat.blurb.ai",
  freelance: "cat.blurb.freelance",
  other: "cat.blurb.other",
};

/** @deprecated Prefer CATEGORY_BLURB_KEYS + t() */
export const CATEGORY_BLURBS: Record<Category, string> = {
  youtube: "Channels, monetization status, and niche audiences.",
  facebook: "Pages and profiles with follower and engagement context.",
  tiktok: "Accounts and growth-ready profiles for short-form content.",
  instagram: "Pages and creator accounts with audience details.",
  x: "X (Twitter) accounts for news, niche, and brand presence.",
  ai: "Prompt packs, automations, and ready-to-use AI setups.",
  freelance: "Design, editing, SEO, and other done-for-you gigs.",
  other: "Subscriptions, seats, and misc. digital offers.",
};
