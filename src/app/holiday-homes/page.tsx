import type { Metadata, Viewport } from "next";
import { FAQ } from "@/components/sections/landing14/faq";
import { Landing14 } from "@/components/sections/landing14/Landing14";

/*
 * Holiday-homes landing (v14): the v12 dark editorial page, copy rewritten for
 * short-let operators. Same components and styles (`.pl12`), scoped extras
 * under `.pl14`. Lives on its own route; the general homepage is unchanged.
 */

// Dark landing surface — match the #0c0c0c brand ground (overrides the light
// root default so mobile browser chrome and form controls read dark here).
export const viewport: Viewport = {
  themeColor: "#0c0c0c",
  colorScheme: "dark",
};

const DESCRIPTION =
  "Persept builds a custom AI Workforce for your holiday home company. It finds landlords, writes proposals, books the cleans, sorts the issues and keeps every home stocked. You press approve.";

export const metadata: Metadata = {
  title: {
    absolute: "Persept: an AI Workforce for holiday home companies",
  },
  description: DESCRIPTION,
  alternates: { canonical: "/holiday-homes" },
  openGraph: {
    title: "Persept: more homes, same team",
    description:
      "A custom AI Workforce for holiday home companies. You press approve.",
    url: "https://persept.ai/holiday-homes",
    type: "website",
    siteName: "Persept",
    locale: "en_US",
    // Image comes from the app/opengraph-image.png file convention (1200×630).
  },
  twitter: {
    card: "summary_large_image",
    title: "Persept: more homes, same team",
    description:
      "A custom AI Workforce for holiday home companies. You press approve.",
    // Image comes from the app/twitter-image.png file convention (1200×630).
  },
};

// FAQPage structured data — mirrors the on-page FAQ so Google can surface the
// questions as rich results. Content is the single source in landing14/faq.ts.
const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map(([question, answer]) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
};

export default function HolidayHomes() {
  return (
    <main>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD is static, server-generated structured data
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
      <Landing14 />
    </main>
  );
}
