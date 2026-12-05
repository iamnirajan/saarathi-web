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
  // Nepali copy for /ne/. Rules and the never-carry list stay English: they are legal terms (see /terms).
  ne: { headline: string; summary: string; bullets: string[] };
}

export const services: Service[] = [
  {
    slug: "errands",
    ne: {
      headline: "ट्रान्सक्रिप्ट, प्रहरी रिपोर्ट, मालपोत, बिल – हामी गरिदिन्छौं।",
      summary: "हामी कार्यालय जान्छौं, लाइनमा बस्छौं र हरेक चरणको फोटो प्रमाण पठाउँछौं।",
      bullets: [
        "विश्वविद्यालय र कार्यालयबाट ट्रान्सक्रिप्ट, चारित्रिक प्रमाणपत्र र अन्य कागजपत्र",
        "प्रहरी रिपोर्ट, वडा कार्यालयको काम, नोटरी र अनुवाद",
        "बिल भुक्तानी: बिजुली, खानेपानी, इन्टरनेट, मालपोत",
        "अख्तियारनामा चाहिने सरकारी काम, हाम्रो साझेदार वकिलमार्फत",
      ],
    },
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
    ne: {
      headline: "साथीले पार्सल ल्याइदियो? हामी लिएर पुर्‍याइदिन्छौं।",
      summary: "काठमाडौं उपत्यकाभित्र हामी आफैं पुर्‍याउँछौं, अन्य सहरमा कुरियरबाट। लिँदा र पुर्‍याउँदा फोटोसहित।",
      bullets: [
        "काठमाडौं उपत्यकाभित्र जहाँसुकै पार्सल लिने र पुर्‍याउने",
        "उपत्यका बाहिर? साझेदार कुरियरमार्फत नेपालका अन्य सहरमा पठाउँछौं, ट्र्याकिङ नम्बरसहित",
        "एयरपोर्ट, साथीको घर वा होटलबाट",
        "लिँदा र पुर्‍याउँदा (वा कुरियरलाई बुझाउँदा) फोटो",
      ],
    },
    anchor: "pickup-drop",
    title: "Pickup & Drop",
    tag: "PICKUP & DROP",
    icon: "truck",
    headline: "Friend brought a parcel? We collect and deliver it.",
    summary:
      "We deliver anywhere in the Kathmandu Valley ourselves, and to other cities by courier. Photos at pickup and drop-off.",
    bullets: [
      "Collect and deliver parcels anywhere in the Kathmandu Valley",
      "Outside the valley? We send it to other cities in Nepal through a partner courier, with the tracking number",
      "From the airport, a friend's home or a hotel",
      "A photo at pickup and at drop-off (or at hand-over to the courier)",
    ],
  },
  {
    slug: "pack-carry",
    ne: {
      headline: "साथी फर्किँदै हुनुहुन्छ? २–३ केजी उहाँसँगै पठाउनुहोस्।",
      summary: "हामी तपाईंको परिवारबाट सामान लिन्छौं, हरेक सामान जाँच्छौं, प्याक गरेर हस्तान्तरण गर्छौं। यात्री र प्राप्तकर्ता दुवैको स्वीकृतिसहित।",
      bullets: [
        "तपाईंको सहरतिर पहिल्यै उड्दै गरेका साथी वा आफन्तका लागि (२–३ केजी)",
        "हरेक सामान खोलेर जाँचिन्छ र फोटो खिचिन्छ",
        "दुवै पक्षले लिखित रूपमा स्वीकृत गरेको सामानको सूची",
        "यात्रीकै अगाडि प्याक गरिन्छ — कहिल्यै सिल गरिएको बाकस होइन",
      ],
    },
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
    ne: {
      headline: "५ केजी? २२ केजी? हामी पार्सल मिलाएर सँगै पठाउँछौं।",
      summary: "परिवारका पार्सल र काठमाडौंमा हामीले किनिदिएका सामान – प्याक गरेर कुरियरबाट सस्तो दरमा पठाइन्छ।",
      bullets: [
        "धेरै परिवारका पार्सल मिलाउने, वा काठमाडौंको किनमेल थप्ने",
        "साझेदार कुरियर वा कार्गो कम्पनीमार्फत थोक दरमा पठाइन्छ",
        "हरेक देशका लागि मासिक \"कार्गो दिन\", बुकिङको अन्तिम मितिसहित",
        "हरेक सामान गन्तव्य देशको आयात नियमअनुसार जाँचिन्छ",
      ],
    },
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
    ne: {
      headline: "नेपाली लुगा र सामान, विदेशमै पठाइदिन्छौं।",
      summary: "कुर्ता सुरुवाल, ढाका टोपी, पश्मिना र अरू – भिडियो कलमा तपाईंसँगै छानेर।",
      bullets: [
        "व्यक्तिगत किनमेल: नेपाली लुगा, ढाका टोपी, पश्मिना, मसला, चाडपर्वका सामान",
        "किन्नुअघि भिडियो कलमा सामान देखाउँछौं",
        "Combine & Ship वा कार्गो साझेदारमार्फत पठाइन्छ",
        "दशैं, तिहार, तीज र नयाँ वर्षअघि सामूहिक अर्डर",
      ],
    },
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
    ne: {
      headline: "तपाईंको घर टाढा छ। हामी छैनौं।",
      summary: "मासिक भ्रमण, बिल भुक्तानी, मर्मत र CCTV – फोटो अपडेटसहित।",
      bullets: [
        "मासिक भ्रमण योजना: घरको जाँच, फोटो र छोटो रिपोर्ट",
        "बिल र शुल्क: बिजुली-पानी, मालपोत र अन्य शुल्क, रसिदसहित",
        "भरपर्दा साझेदार प्लम्बर, इलेक्ट्रिसियन र पेन्टरमार्फत मर्मत",
        "CCTV जडान र मासिक जाँच, तपाईंको घर-जग्गा मात्र",
      ],
    },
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
