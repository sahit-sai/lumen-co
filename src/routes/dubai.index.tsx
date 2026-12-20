import { createFileRoute } from "@tanstack/react-router";
import ServicePageTemplate from "@/app/components/ServicePageTemplate";
import { buildSeoMeta } from "@/lib/seo";

const FAQS = [
  {
    question: "Does Lumen & Co work with businesses in Dubai and the UAE?",
    answer:
      "Yes. We work with brands in Dubai, Abu Dhabi and across the UAE fully online. India and the UAE are only 1.5 hours apart, so calls and approvals happen in your working day.",
  },
  {
    question: "Can you make ads in English and Arabic?",
    answer:
      "We produce English creative in-house, and Arabic versions of a campaign can be added on request so the same ads run in both languages.",
  },
  {
    question: "Which industries do you work with in Dubai?",
    answer:
      "Real estate, aesthetic and dental clinics, hospitality, restaurants, e-commerce and B2B services. We focus on brands that want leads and bookings, not only followers.",
  },
  {
    question: "What does a Gen AI marketing agency do for a Dubai brand?",
    answer:
      "We use generative AI to make many video and image ad variations quickly, test them on Meta, TikTok, Snapchat and Google, and scale the ones that bring the cheapest qualified leads. Human creative directors check every piece for brand and cultural fit.",
  },
  {
    question: "How is pricing handled for UAE clients?",
    answer:
      "Plans are quoted in AED or USD after a free strategy call, based on creative volume and channels. Month-to-month after the first 90-day sprint.",
  },
];

export const Route = createFileRoute("/dubai/")({
  head: () =>
    buildSeoMeta({
      title: "Gen AI Marketing Agency in Dubai & UAE | Lumen & Co",
      description:
        "Creative digital marketing and Gen AI ads for Dubai and UAE brands. AI video ads, reels, Meta and Google ads, SEO and automation. Free call.",
      canonicalPath: "/dubai/",
      locale: "en_AE",
      marketAlternates: true,
      areaServed: ["AE"],
      keywords: [
        "Gen AI marketing agency Dubai",
        "AI marketing agency Dubai",
        "creative digital marketing agency Dubai",
        "digital marketing agency UAE",
        "AI video ads Dubai",
        "real estate marketing agency Dubai",
      ],
      breadcrumbs: [
        { name: "Home", item: "/" },
        { name: "Dubai & UAE", item: "/dubai/" },
      ],
      serviceSchema: {
        serviceType: "Creative Digital Marketing & Gen AI Advertising",
        name: "Gen AI and Creative Marketing Agency for Dubai and the UAE",
        description:
          "Gen AI ads, video editing, social creatives, Meta/Google/Snapchat ads, SEO and marketing automation for brands in Dubai and the UAE.",
      },
      faqs: FAQS,
    }),
  component: DubaiPage,
});

function DubaiPage() {
  return (
    <ServicePageTemplate
      eyebrow="lumen&co • Dubai & UAE"
      h1="Gen AI & Creative Marketing Agency for Dubai and the UAE"
      heroSubtitle="Lumen & Co helps Dubai and UAE brands win attention in one of the world's most competitive ad markets. We make Gen AI video ads, reels and social creatives, run Meta, Google, TikTok and Snapchat campaigns, and automate lead follow-up so no enquiry goes cold."
      targetMarket="Global"
      metrics={[
        { value: "+1.5 hrs", label: "Time Difference", sub: "same-day calls and approvals" },
        { value: "EN + AR", label: "Campaign Languages", sub: "Arabic versions on request" },
        { value: "AED / USD", label: "Flexible Billing", sub: "month-to-month after 90 days" },
        { value: "1 team", label: "Creative + Ads + Automation", sub: "one accountable partner" },
      ]}
      problemTitle="Why Dubai Ad Budgets Burn Fast"
      problemDescription="Dubai audiences see premium ads all day. Brands that run the same few creatives watch costs climb, and leads from real estate, clinics and hospitality often go cold because nobody replies within minutes."
      problemPoints={[
        "Ad creative fatigues in days in a crowded, high-spend market",
        "Slow replies to WhatsApp and form leads lose high-value enquiries",
        "Separate vendors for content, ads and CRM that don't talk to each other",
        "Little visibility in Google Maps or AI assistants when buyers search",
      ]}
      solutionTitle="High-Volume Creative, Fast Follow-Up"
      solutionDescription="We pair Gen AI creative production with automation, so you get more tested ads and every lead gets an answer."
      solutionPoints={[
        {
          title: "Gen AI Video & Image Ads",
          description:
            "Premium-looking AI ads and edits in days, with many hooks to test across Meta, TikTok, Snapchat and YouTube.",
        },
        {
          title: "Lead Automation & AI Follow-Up",
          description:
            "Instant WhatsApp and email replies, lead scoring and CRM routing so your sales team talks to warm leads first.",
        },
        {
          title: "Local SEO, GEO & Google Maps",
          description:
            "Google Business Profile, Dubai-focused content and entity building so Google and AI assistants recommend you.",
        },
      ]}
      processSteps={[
        { number: "Step 01", title: "Free Growth Call", description: "We review your ads, funnel and lead handling.", timeline: "Week 1" },
        { number: "Step 02", title: "Creative & Automation Plan", description: "A 90-day plan for creative volume, channels and lead follow-up.", timeline: "Week 1–2" },
        { number: "Step 03", title: "Launch Sprint", description: "First AI ad batch, campaigns and WhatsApp automations go live.", timeline: "Weeks 2–4" },
        { number: "Step 04", title: "Test & Scale", description: "Weekly creative tests and monthly reviews on cost per qualified lead.", timeline: "Ongoing" },
      ]}
      deliverables={[
        "Monthly Gen AI video and static ads in English, with Arabic versions on request",
        "Meta, Google, TikTok and Snapchat campaign management",
        "WhatsApp and email lead follow-up automation connected to your CRM",
        "Google Business Profile, local SEO and GEO for Dubai searches",
        "A named project lead and calls in UAE business hours",
      ]}
      pricingHint={{
        badge: "UAE Plans",
        headline: "Monthly Plans in AED or USD",
        details:
          "Pricing is set after a free call, based on creative volume, channels and automation needs. Month-to-month after the first 90 days.",
      }}
      faqs={FAQS}
      relatedLinks={[
        { label: "AI Marketing Automation", href: "/services/ai-automation/", badge: "Service" },
        { label: "Gen AI Ads", href: "/services/gen-ai-ads/", badge: "Service" },
        { label: "United Kingdom", href: "/uk/", badge: "Market" },
        { label: "Book a Free Call", href: "/contact/", badge: "Contact" },
      ]}
    />
  );
}
