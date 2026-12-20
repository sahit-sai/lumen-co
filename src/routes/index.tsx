import { createFileRoute } from "@tanstack/react-router";
import App from "@/app/App";
import { buildSeoMeta, ORGANIZATION_SCHEMA, WEBSITE_SCHEMA } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    buildSeoMeta({
      title: "Lumen & Co | Creative & Gen AI Marketing Agency in India",
      description:
        "Creative digital marketing and Gen AI agency from India. AI ads, reels, SEO, Meta ads and automation for brands in India, US, UK and Dubai.",
      canonicalPath: "/",
      marketAlternates: true,
      keywords: [
        "creative digital marketing agency in India",
        "Gen AI marketing agency India",
        "AI automation agency India",
        "best creative agency in India",
        "AI marketing agency India",
        "Gen AI ad agency India",
        "video editing agency India",
        "Meta ads agency India",
        "SEO services India for small business",
        "CRO agency India",
        "digital marketing agency Visakhapatnam",
      ],
      customSchema: [ORGANIZATION_SCHEMA, WEBSITE_SCHEMA],
      faqs: [
        {
          question: "How much does Lumen & Co charge?",
          answer:
            "US plans start at $600/month. India and custom packages are quoted after a free strategy call.",
        },
        {
          question: "Do you work with clients outside India?",
          answer:
            "Yes. We work fully online with brands in the United States, the United Kingdom and the UAE (Dubai), on calls in their working hours, alongside our clients across India.",
        },
        {
          question: "What services does Lumen & Co provide?",
          answer:
            "We provide Gen AI ads, AI marketing automation, video editing and reels, social creatives, Meta and Google ads, SEO and GEO (getting cited by AI assistants), and CRO for brands in India, the US, the UK and the UAE.",
        },
        {
          question: "Where is Lumen & Co based?",
          answer:
            "Lumen & Co is based in Visakhapatnam, Andhra Pradesh, India, serving brands across India and international clients in the US, UK and Dubai.",
        },
        {
          question: "What is a Gen AI marketing agency?",
          answer:
            "A Gen AI marketing agency uses generative AI models to make ads, videos and content faster, with human creative directors setting strategy and checking quality. Lumen & Co uses Gen AI to produce and test many ad variations in days, then scales the ones that lower cost per lead.",
        },
      ],
    }),
  component: App,
});
