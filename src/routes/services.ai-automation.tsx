import { createFileRoute } from "@tanstack/react-router";
import ServicePageTemplate from "@/app/components/ServicePageTemplate";
import { buildSeoMeta } from "@/lib/seo";

const FAQS = [
  {
    question: "What does an AI automation agency do for marketing?",
    answer:
      "An AI automation agency connects your ad platforms, website forms, WhatsApp, email and CRM, and uses AI to reply to leads, qualify them, route them to sales and report results, so fewer leads are lost and your team does less manual work.",
  },
  {
    question: "Which tasks can you automate?",
    answer:
      "Common ones are instant WhatsApp and email replies to new leads, lead scoring, appointment booking, follow-up sequences, review requests, weekly reporting and content repurposing from one video into many posts.",
  },
  {
    question: "Which tools do you work with?",
    answer:
      "We work with tools such as Make, Zapier and n8n, WhatsApp Business, HubSpot, Zoho, GoHighLevel, Google Sheets, Meta and Google lead forms, and large language models from OpenAI, Anthropic and Google. We pick tools based on what you already use.",
  },
  {
    question: "Is my customer data safe?",
    answer:
      "We use your own accounts where possible, give automations the minimum access they need, and document every workflow so you own and control it.",
  },
  {
    question: "How quickly will I see results?",
    answer:
      "Most lead follow-up automations go live in two to four weeks. The fastest wins usually come from replying to new leads within a minute instead of hours.",
  },
];

export const Route = createFileRoute("/services/ai-automation")({
  head: () =>
    buildSeoMeta({
      title: "AI Marketing Automation Agency India | Lumen & Co",
      description:
        "AI automation for marketing and sales: instant lead replies, WhatsApp and CRM workflows, AI agents and reporting. For India, US, UK and Dubai.",
      canonicalPath: "/services/ai-automation/",
      keywords: [
        "AI automation agency",
        "AI automation agency India",
        "marketing automation agency India",
        "AI agents for marketing",
        "WhatsApp automation agency",
        "lead follow-up automation",
      ],
      breadcrumbs: [
        { name: "Home", item: "/" },
        { name: "Services", item: "/#services" },
        { name: "AI Automation", item: "/services/ai-automation/" },
      ],
      serviceSchema: {
        serviceType: "AI Marketing Automation",
        name: "AI Marketing Automation Agency Services",
        description:
          "AI-powered lead follow-up, WhatsApp and CRM workflows, AI agents and automated reporting for marketing and sales teams.",
      },
      faqs: FAQS,
    }),
  component: AiAutomationPage,
});

function AiAutomationPage() {
  return (
    <ServicePageTemplate
      eyebrow="lumen&co • AI Automation"
      h1="AI Marketing Automation That Stops Leads Going Cold"
      heroSubtitle="Lumen & Co builds AI automations for marketing and sales teams: instant replies to every lead, WhatsApp and CRM workflows, AI agents that qualify enquiries, and reports that write themselves. For brands in India, the US, the UK and Dubai."
      targetMarket="Global"
      metrics={[
        { value: "< 1 min", label: "Lead Reply Time", sub: "on WhatsApp and email" },
        { value: "2–4 wks", label: "To Go Live", sub: "for core workflows" },
        { value: "You own it", label: "Your Accounts", sub: "documented workflows" },
        { value: "24/7", label: "Always On", sub: "no lead waits overnight" },
      ]}
      problemTitle="You Pay for Leads, Then Lose Them"
      problemDescription="Most businesses spend heavily to get enquiries, then reply hours later, forget to follow up, or bury leads in spreadsheets. Every slow reply hands the customer to a competitor."
      problemPoints={[
        "Leads wait hours or days for a first reply",
        "No consistent follow-up after the first message",
        "Sales teams waste time on unqualified enquiries",
        "Reporting is copied by hand from five different tools",
      ]}
      solutionTitle="Automation Built Around Your Funnel"
      solutionDescription="We map how leads reach you today, then automate the slow, manual steps without losing the human touch."
      solutionPoints={[
        {
          title: "Instant Lead Response",
          description:
            "AI-written WhatsApp and email replies the moment a lead arrives from ads, your site or Google.",
        },
        {
          title: "AI Lead Qualification",
          description:
            "AI agents ask the right questions, score leads and book calls, then hand hot leads to your team.",
        },
        {
          title: "Automated Reporting",
          description:
            "Ad, CRM and sales data pulled into one weekly report, with plain-English AI summaries.",
        },
      ]}
      processSteps={[
        { number: "Step 01", title: "Funnel Mapping", description: "Map every lead source, tool and manual step.", timeline: "Week 1" },
        { number: "Step 02", title: "Workflow Design", description: "Agree on the automations, messages and hand-off rules.", timeline: "Week 1–2" },
        { number: "Step 03", title: "Build & Test", description: "Build in your accounts and test with real leads.", timeline: "Weeks 2–4" },
        { number: "Step 04", title: "Monitor & Improve", description: "Track reply times, conversions and improve monthly.", timeline: "Ongoing" },
      ]}
      deliverables={[
        "Lead capture from Meta, Google, website and WhatsApp into one CRM",
        "Instant AI replies and multi-step follow-up sequences",
        "AI lead qualification and appointment booking",
        "Automated weekly marketing and sales reports",
        "Full documentation and handover of every workflow",
      ]}
      pricingHint={{
        badge: "Automation Projects",
        headline: "Fixed-Price Builds, Optional Monthly Care",
        details:
          "Automations are scoped and priced after a free call. Ongoing monitoring and improvements are available monthly.",
      }}
      faqs={FAQS}
      relatedLinks={[
        { label: "Gen AI Marketing Agency", href: "/services/ai-marketing/", badge: "Service" },
        { label: "Analytics & CRO", href: "/services/analytics-cro/", badge: "Service" },
        { label: "Dubai & UAE", href: "/dubai/", badge: "Market" },
        { label: "Book a Free Call", href: "/contact/", badge: "Contact" },
      ]}
    />
  );
}
