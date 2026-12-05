import type { IconKey } from "./icons";

export interface Service {
  slug: string;
  anchor: string;
  title: string;
  tag: string; // short all-caps label, as on the carousel slides
  icon: IconKey;
  headline: string; // matches the canvas carousel headline for this service
  summary: string;
  bullets: string[];
  rules?: string[]; // Pack & Carry mandatory rules
  neverCarry?: string[]; // Pack & Carry "never carry" list
}

export const services: Service[] = [
  {
    slug: "errands",
    anchor: "errands",
    title: "Errands",
    tag: "ERRANDS",
    icon: "document",
    headline: "Transcripts, police reports, land tax, bills – done for you.",
    summary:
      "We visit the offices, wait in the queues and send you photo proof at every step.",
    bullets: [
      "Transcripts, character certificates and other documents from universities and offices",
      "Police reports, ward office work, notary and translation",
      "Bill payments: electricity, water, internet, land tax",
      "Government work needing a Power of Attorney, through our partner lawyer",
    ],
  },
  {
    slug: "pickup-drop",
    anchor: "pickup-drop",
    title: "Pickup & Drop",
    tag: "PICKUP & DROP",
    icon: "truck",
    headline: "Friend brought a parcel? We collect and deliver it.",
    summary:
      "Anywhere in the Kathmandu Valley, with photos at pickup and at drop-off.",
    bullets: [
      "Collect and deliver parcels anywhere in the Kathmandu Valley",
      "From the airport, a friend's home or a hotel",
      "A photo at pickup and at drop-off",
    ],
  },
  {
    slug: "pack-carry",
    anchor: "pack-carry",
    title: "Pack & Carry",
    tag: "PACK & CARRY",
    icon: "plane",
    headline: "Friend flying back? Send 2–3 kg with them.",
    summary:
      "We collect from your family, check every item, pack it and hand it over. Approved by the traveller and the receiver.",
    bullets: [
      "For a friend or relative already flying to your city (2–3 kg)",
      "Every item is opened, checked and photographed",
      "An itemised list approved in writing by both sides",
      "Packed in front of the traveller — never a sealed box",
    ],
    rules: [
      "The sender and the traveller already know each other. We never match strangers.",
      "The traveller agrees in writing to carry it, and confirms the weight they have room for.",
      "Every item is checked against the destination country's rules and photographed.",
      "Both the traveller and the receiver approve the itemised list in writing.",
      "Quantities stay at personal or gift level — no trade quantities.",
      "The traveller is legally responsible for what they carry. Customs duties and confiscations are not Saarathi's liability.",
    ],
    neverCarry: [
      "Cash and gold",
      "Liquids",
      "Prescription medicines",
      "Bulk electronics, lithium batteries and power banks",
      "Anything sealed by a third party",
      "Anything banned in the destination country",
    ],
  },
  {
    slug: "combine-ship",
    anchor: "combine-ship",
    title: "Combine & Ship",
    tag: "COMBINE & SHIP",
    icon: "boxCheck",
    headline: "Sending 5 kg? 22 kg? We combine parcels and ship together.",
    summary:
      "Family parcels plus anything we buy for you in Kathmandu – packed and sent by courier at a better rate.",
    bullets: [
      "Combine parcels from several families, or top up with Kathmandu shopping",
      "Sent through a partner courier or cargo company at bulk rates",
      "Scheduled monthly \"cargo days\" per country, with a booking cutoff",
      "Every item checked against the destination country's import rules",
    ],
  },
  {
    slug: "shop-ship",
    anchor: "shop-ship",
    title: "Shop & Ship",
    tag: "SHOP & SHIP",
    icon: "bag",
    headline: "Nepali clothes and products, shipped to you abroad.",
    summary:
      "Kurta suruwal, dhaka topi, pashmina and more – picked with you on video call.",
    bullets: [
      "Personal shopping: Nepali clothes, dhaka topi, pashmina, spices, festival items",
      "We show you items on a video call before buying",
      "Shipped through Combine & Ship or a cargo partner",
      "Group orders before Dashain, Tihar, Teej and New Year",
    ],
  },
  {
    slug: "home-care",
    anchor: "home-care",
    title: "Home Care",
    tag: "HOME CARE",
    icon: "home",
    headline: "Your home is far. We're not.",
    summary:
      "Monthly visits, bill payments, repairs and CCTV – with photo updates sent to you.",
    bullets: [
      "Monthly visit plan: a site check, photos and a short report",
      "Bills and fees: utilities, land tax and fees, with receipts",
      "Repairs through vetted partner plumbers, electricians and painters",
      "CCTV setup and monthly check, covering only your property",
    ],
  },
];

export function findService(slug: string | undefined) {
  return services.find((s) => s.slug === slug);
}
