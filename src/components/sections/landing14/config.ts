// Config for the v14 holiday-homes landing. Same shape intent as v12 but the
// pricing is now a one-off setup fee plus a monthly fee, with real figures.
// WhatsApp + LinkedIn reuse the shared chrome exports so there is one source
// of truth across the marketing pages.
export { LINKEDIN_HREF, WHATSAPP_HREF } from "../pl-chrome";

export const EMAIL = "khizr@persept.ai";
export const EMAIL_HREF =
  "mailto:khizr@persept.ai?subject=AI%20Workforce%20for%20holiday%20homes";
export const GYST_HREF = "/projects/gyst";

// pricing — two cards: a one-off setup, then a monthly fee. Real figures.
export type Plan = {
  name: string;
  tag: string; // small chip next to the name
  featured?: boolean; // Setup — accent border
  amt: string; // large price
  suffix: string; // small grey suffix ("to 12,000" or "/ month")
  copy: string;
  cta: string;
};

export const PLANS: Plan[] = [
  {
    name: "Setup",
    tag: "One-off",
    featured: true,
    amt: "AED 8,000",
    suffix: "to 12,000",
    copy: "Priced on your project brief. Your agents and a portal in your branding, built and connected to your PMS in four weeks. Walkthrough for your team included.",
    cta: "Start a project",
  },
  {
    name: "Your workforce",
    tag: "Monthly",
    amt: "AED 4,000",
    suffix: "/ month",
    copy: "Starts at go-live. Covers up to 20 homes, with hosting and AI usage included. Three months minimum, then month to month.",
    cta: "Book a call",
  },
];

// "Persept runs on Persept" proof stats (unchanged from the general landing —
// these describe Persept's own workforce, not the client's).
export const PROOF = {
  companies: "1,284",
  month: "September",
  emails: "418",
  proposals: "23",
} as const;

// founder — photo still a slot (none supplied yet)
export const FOUNDER = {
  name: "Khizr Malik",
  photo: null as string | null,
} as const;
