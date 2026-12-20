import { createFileRoute } from "@tanstack/react-router";
import ServicePageTemplate from "@/app/components/ServicePageTemplate";
import { buildSeoMeta } from "@/lib/seo";

const FAQS = [
  {
    question: "Do you work with UK businesses from India?",
    answer:
      "Yes. Lumen & Co works with UK brands fully online. Strategy calls run in UK business hours (GMT/BST), and creative work is delivered overnight, so you get finished ads and edits at the start of your working day.",
  },
  {
    question: "What services do you offer UK brands?",
    answer:
      "We make Gen AI video and image ads, edit reels and YouTube videos, design social creatives, run Meta and Google ads, and handle SEO and GEO so your brand shows up in Google and in AI assistants like ChatGPT, Gemini and Perplexity.",
  },
  {
    question: "How much does it cost for a UK company?",
    answer:
      "Plans are priced in GBP after a free strategy call, based on how many creatives, videos and channels you need. Most UK clients pay a fraction of what a London in-house creative team or agency would cost.",
  },
  {
    question: "Are your ads compliant with UK advertising rules?",
    answer:
      "We write and review ad copy against the CAP Code and platform policies, and flag claims that need evidence. Final sign-off on regulated claims stays with you.",
  },
  {
    question: "Can you act as a white-label creative team for a UK agency?",
    answer:
      "Yes. Many UK agencies use us as their behind-the-scenes Gen AI and video production team, under their own brand, with an NDA and a dedicated project lead.",
  },
];

export const Route = createFileRoute("/uk/")({
  head: () =>
    buildSeoMeta({
      title: "Gen AI & Creative Marketing Agency UK | Lumen & Co",
      description:
        "Creative digital marketing and Gen AI ads for UK brands. AI video ads, reels, Meta ads, SEO and GEO, with calls in UK hours. Book a free call.",
      canonicalPath: "/uk/",
      locale: "en_GB",
      marketAlternates: true,
      areaServed: ["GB"],
      keywords: [
        "Gen AI marketing agency UK",
        "AI marketing agency UK",
        "creative digital marketing agency UK",
        "AI video ads agency UK",
        "offshore marketing team UK",
        "white label creative agency UK",
      ],
      breadcrumbs: [
        { name: "Home", item: "/" },
        { name: "United Kingdom", item: "/uk/" },
      ],
      serviceSchema: {
        serviceType: "Creative Digital Marketing & Gen AI Advertising",
        name: "Gen AI and Creative Marketing Agency for the UK",
        description:
          "Gen AI ads, video editing, social creatives, paid social and SEO/GEO for UK brands and agencies, delivered by Lumen & Co's team in India.",
      },
      faqs: FAQS,
    }),
  component: UkPage,
});

function UkPage() {
  return (
    <ServicePageTemplate
      eyebrow="lumen&co • United Kingdom"
      h1="Creative & Gen AI Marketing Agency for UK Brands"
      heroSubtitle="Lumen & Co is the creative and Gen AI marketing team behind fast-growing UK brands and agencies. We make AI video ads, reels and social creatives, run Meta and Google ads, and get you found on Google and in AI assistants, with calls in UK hours."
      targetMarket="Global"
      metrics={[
        { value: "UK hours", label: "Live Strategy Calls", sub: "GMT and BST overlap" },
        { value: "Overnight", label: "Creative Turnaround", sub: "work lands before 9am" },
        { value: "GBP", label: "Local Billing", sub: "month-to-month after 90 days" },
        { value: "1 team", label: "Creative + Ads + SEO", sub: "no hand-offs between agencies" },
      ]}
      problemTitle="Why UK Brands Overpay for Creative"
      problemDescription="London agency retainers and in-house hires make it expensive to produce the volume of fresh ads that Meta, TikTok and YouTube now reward. Most brands end up running the same few creatives until they fatigue, and cost per lead climbs."
      problemPoints={[
        "Too few new ad creatives each month to beat ad fatigue",
        "High London agency fees for edits and design that could be produced faster",
        "No visibility in AI assistants when buyers ask ChatGPT or Gemini for recommendations",
        "Separate agencies for creative, paid social and SEO that don't share data",
      ]}
      solutionTitle="A Senior Creative Team, Priced for Growth"
      solutionDescription="We combine Gen AI production with human creative direction, so you get more tested creative, faster, from one accountable team."
      solutionPoints={[
        {
          title: "Gen AI Ad Production",
          description:
            "AI video and image ads in days, with many hooks and variations to test on Meta, TikTok and YouTube.",
        },
        {
          title: "Paid Social & Search",
          description:
            "Meta and Google campaigns built around your margins, with weekly creative testing and clear reporting.",
        },
        {
          title: "SEO + GEO for UK Search",
          description:
            "Technical SEO, UK-focused content and entity building so Google and AI assistants recommend your brand.",
        },
      ]}
      processSteps={[
        { number: "Step 01", title: "Free Growth Call", description: "We review your ads, site and search presence on a call in UK hours.", timeline: "Week 1" },
        { number: "Step 02", title: "Creative & Channel Plan", description: "A 90-day plan with creative volume, channels and the numbers we'll be judged on.", timeline: "Week 1–2" },
        { number: "Step 03", title: "Launch Sprint", description: "First batch of AI ads, edits and landing page fixes go live.", timeline: "Weeks 2–4" },
        { number: "Step 04", title: "Test & Scale", description: "Weekly creative tests, monthly reviews and scaling what lowers your cost per lead.", timeline: "Ongoing" },
      ]}
      deliverables={[
        "Monthly batches of Gen AI video and static ads sized for Meta, TikTok and YouTube",
        "Reels, Shorts and YouTube edits with captions, hooks and motion graphics",
        "Meta and Google Ads management with weekly creative testing",
        "SEO and GEO: technical fixes, UK-targeted content and AI-assistant visibility",
        "A named project lead and calls in UK business hours",
      ]}
      pricingHint={{
        badge: "UK Plans",
        headline: "Monthly Plans in GBP",
        details:
          "Pricing is set after a free call, based on creative volume and channels. No long lock-in: month-to-month after the first 90-day sprint.",
      }}
      faqs={FAQS}
      relatedLinks={[
        { label: "Gen AI Ads", href: "/services/gen-ai-ads/", badge: "Service" },
        { label: "AI Marketing Agency", href: "/services/ai-marketing/", badge: "Service" },
        { label: "Dubai & UAE", href: "/dubai/", badge: "Market" },
        { label: "Book a Free Call", href: "/contact/", badge: "Contact" },
      ]}
    />
  );
}
