// The journeys on the user guide's Workflows tab, from the Dallal Hoolee
// admin prototype. A step with `href` links to the page where it happens
import type { LocalizedText } from "./page-guides";

export type HelpWorkflow = {
  key: string;
  title: LocalizedText;
  summary: LocalizedText;
  steps: { text: LocalizedText; href?: string }[];
};

export const helpWorkflows: HelpWorkflow[] = [
  {
    key: "listing",
    title: { en: "Listing journey", ar: "رحلة الإعلان" },
    summary: {
      en: "From a trader publishing to the item being sold or expiring.",
      ar: "من نشر التاجر للإعلان حتى بيع القطعة أو انتهاء الإعلان.",
    },
    steps: [
      { text: { en: "The trader publishes the listing.", ar: "التاجر ينشر." } },
      {
        text: {
          en: "Automatic check: banned words, unrealistic price, new store.",
          ar: "فحص تلقائي (كلمات محظورة، سعر غير منطقي، متجر جديد).",
        },
      },
      {
        text: { en: "It lands in the review queue.", ar: "قائمة المراجعة." },
        href: "/listings",
      },
      {
        text: {
          en: "Accept, request changes or reject.",
          ar: "قبول / طلب تعديل / رفض.",
        },
        href: "/listings",
      },
      {
        text: { en: "It is published on the site.", ar: "ينشر على الموقع." },
      },
      { text: { en: "Reserved.", ar: "محجوز." } },
      {
        text: { en: "Sold or expired.", ar: "مُباع أو منتهي." },
        href: "/listings",
      },
    ],
  },
  {
    key: "sellRequest",
    title: {
      en: "Sell request journey (“Offer your gold to traders”)",
      ar: "رحلة طلب البيع («اعرض دهبك على التجار»)",
    },
    summary: {
      en: "From an individual uploading an item to the deal being completed.",
      ar: "من رفع الفرد للقطعة حتى إتمام الصفقة.",
    },
    steps: [
      {
        text: {
          en: "The individual uploads the item.",
          ar: "الفرد يرفع القطعة.",
        },
        href: "/sell-requests",
      },
      { text: { en: "Review.", ar: "مراجعة." }, href: "/sell-requests" },
      {
        text: {
          en: "It is sent to the traders in their city.",
          ar: "تُرسل للتجار في مدينته.",
        },
      },
      {
        text: {
          en: "Traders send price offers.",
          ar: "التجار يرسلون عروض أسعار.",
        },
      },
      {
        text: {
          en: "The individual accepts an offer.",
          ar: "الفرد يقبل عرضًا.",
        },
      },
      {
        text: {
          en: "Booking and an appointment at the store.",
          ar: "حجز وموعد في المتجر.",
        },
      },
      { text: { en: "The item is inspected.", ar: "فحص القطعة." } },
      {
        text: {
          en: "Final price (if it is lower, the reason is written).",
          ar: "السعر النهائي (لو أقل يُكتب السبب).",
        },
        href: "/sell-requests",
      },
      { text: { en: "The deal is completed.", ar: "إتمام الصفقة." } },
    ],
  },
  {
    key: "trader",
    title: { en: "Trader journey", ar: "رحلة التاجر" },
    summary: {
      en: "From registration to an active, paying store.",
      ar: "من التسجيل حتى متجر نشط ومشترك.",
    },
    steps: [
      {
        text: {
          en: "Register and verify identity with the camera.",
          ar: "تسجيل وتوثيق الهوية بالكاميرا.",
        },
        href: "/verifications",
      },
      {
        text: {
          en: "Store application (licence and location).",
          ar: "طلب متجر (رخصة + موقع).",
        },
        href: "/verifications",
      },
      {
        text: {
          en: "Review by the verification team.",
          ar: "مراجعة فريق التوثيق.",
        },
        href: "/verifications",
      },
      {
        text: {
          en: "Acceptance starts a free trial ({trialDays}).",
          ar: "القبول يبدأ تجربة مجانية ({trialDays}).",
          plain: {
            en: "Acceptance starts a free trial.",
            ar: "القبول يبدأ تجربة مجانية.",
          },
        },
        href: "/stores",
      },
      {
        text: {
          en: "Subscription to a plan ({plans}).",
          ar: "اشتراك في باقة ({plans}).",
          plain: { en: "Subscription to a plan.", ar: "اشتراك في باقة." },
        },
        href: "/subscriptions",
      },
      {
        text: {
          en: "Renewal, or a 7-day grace period.",
          ar: "تجديد أو فترة سماح 7 أيام.",
        },
        href: "/subscriptions",
      },
      {
        text: {
          en: "Suspension when payment is not made.",
          ar: "إيقاف عند عدم الدفع.",
        },
        href: "/stores",
      },
    ],
  },
];
