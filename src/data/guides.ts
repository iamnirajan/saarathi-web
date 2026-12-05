// DRAFT guides, written from general knowledge and NOT yet verified against a real job.
// Set `verified: true` only after you (or a worker) have done that job once and corrected the steps.
// Unverified guides are listed at /guides but are not linked from the footer or sitemap.
export interface Guide {
  slug: string;
  title: string;
  service: string; // label passed to waLink()
  intro: string;
  steps: string[];
  usuallyNeeded: string[];
  verified: boolean;
}

export const guides: Guide[] = [
  {
    slug: "tu-transcript-from-abroad",
    title: "How to get a TU transcript while you're abroad",
    service: "Errands",
    intro:
      "Tribhuvan University has moved transcript applications online, but many students still need someone in Kathmandu to follow up, collect the printed copy and send it on.",
    steps: [
      "Log in to the university's student exam portal and apply for the transcript or provisional certificate online.",
      "Pay the fee shown on the portal.",
      "When the document is ready, someone must collect it from the exam office (or the college), unless the portal offers delivery.",
      "Check the name, roll number and marks before leaving the counter.",
      "Courier it to you, or scan it first if a scan is enough for your application.",
    ],
    usuallyNeeded: ["Your student ID or roll number", "A copy of your citizenship or passport", "A letter of authority if someone else collects it"],
    verified: false,
  },
  {
    slug: "police-report-from-abroad",
    title: "How to get a police report from Nepal while you're abroad",
    service: "Errands",
    intro: "Visa and immigration offices often ask for a police clearance. The application usually needs someone to appear in person in Nepal.",
    steps: [
      "Confirm exactly which document your visa office wants and in what format.",
      "Prepare your passport and citizenship copies and passport photos.",
      "Someone with your written authority submits the application at the correct police office.",
      "Collect the report, check every detail, and courier it or scan it.",
    ],
    usuallyNeeded: ["Passport and citizenship copies", "Passport-size photos", "Written authority letter"],
    verified: false,
  },
  {
    slug: "character-certificate-from-abroad",
    title: "How to get a character certificate from Nepal while you're abroad",
    service: "Errands",
    intro: "Universities and employers abroad sometimes ask for a character certificate from your school, college or ward office.",
    steps: [
      "Ask the receiving organisation which issuer they accept (college, ward office or both).",
      "Send us the request letter or a photo of the requirement.",
      "A representative applies, waits for it to be signed and stamped, and checks the details.",
      "Scan or courier the original to you.",
    ],
    usuallyNeeded: ["Your ID copies", "The receiving organisation's requirement", "Written authority letter"],
    verified: false,
  },
  {
    slug: "pay-land-tax-from-abroad",
    title: "How to pay land tax in Nepal while you're abroad",
    service: "Errands",
    intro: "Unpaid land tax can turn into penalties and trouble when you sell or transfer. Someone local usually has to pay it at the office.",
    steps: [
      "Find the plot number and the local office that collects the tax.",
      "Ask the office for the amount due and the receipt format.",
      "Pay at the office (or online where the office allows it) and keep the official receipt.",
      "Photograph the receipt and keep the original safe.",
    ],
    usuallyNeeded: ["Plot (kitta) number and owner name", "Last receipt, if you have it", "Written authority letter"],
    verified: false,
  },
  {
    slug: "what-to-send-with-a-friend-japan-australia",
    title: "What you can and can't send with a friend flying from Nepal to Japan or Australia",
    service: "Pack & Carry",
    intro:
      "Customs and quarantine rules decide what is allowed, and the traveller is the one answerable at the airport. We only handle items that are legal in Nepal and in the country they are going to.",
    steps: [
      "Japan: meat and meat products (including dried meat and jerky) are banned in passenger baggage, and most fresh fruit and vegetables are too. Seeds, grains, beans and plants need a government plant-health certificate, and anything with soil is banned. Animal and plant products must be shown at the quarantine counter on arrival. Check dairy with the Japanese agriculture ministry (MAFF) first.",
      "Australia: declare all food, including spices, herbs, tea, rice, nuts, dried fruit, dairy and meat. Declared items may be inspected, treated, sent back or destroyed, and failing to declare is what leads to penalties.",
      "Leaving Nepal: gold, silver, precious stones, wildlife products and drugs are prohibited to take out, and antiques need a certificate from the Department of Archaeology. Large amounts of cash have to be declared, and the limits differ between sources, so we do not carry cash at all.",
      "The traveller agrees to carry each item, and both the traveller and the receiver approve the full item list in writing. We never match strangers.",
      "Clothes, shoes, books and small gifts are usually the safest things to send. For anything else, ask us and we check it before it goes in the bag.",
    ],
    usuallyNeeded: ["The itemised list", "Written agreement from the traveller", "Receiver's name and address in the destination country"],
    verified: false,
  },
  {
    slug: "send-parcel-nepal-to-japan",
    title: "How to send a parcel from Nepal to Japan",
    service: "Combine & Ship",
    intro: "Couriers charge much less per kilo for a full box than for a single small parcel, so combining parcels saves money.",
    steps: [
      "List every item and check it against Japan's import rules before buying or packing.",
      "Leave out anything restricted: meat and dairy, plants and seeds, and liquids the courier will not take.",
      "Weigh and pack, and keep the itemised list inside the box.",
      "Book with a courier or cargo company, and keep the tracking number.",
      "Expect customs checks and possibly duty on arrival.",
    ],
    usuallyNeeded: ["Item list with values", "Receiver's name, address and phone in Japan", "ID copy for the courier"],
    verified: false,
  },
  {
    slug: "send-parcel-nepal-to-australia",
    title: "How to send a parcel from Nepal to Australia",
    service: "Combine & Ship",
    intro: "Australia has strict biosecurity rules, so food items are the most common reason a parcel is held or destroyed.",
    steps: [
      "Check Australia's list of items you cannot bring in before packing anything edible.",
      "Declare every item honestly on the courier form.",
      "Pack, photograph the contents and keep the itemised list.",
      "Book with a courier or cargo company and keep the tracking number.",
    ],
    usuallyNeeded: ["Item list with values", "Receiver's name, address and phone in Australia", "ID copy for the courier"],
    verified: false,
  },
];

export const findGuide = (slug: string | undefined) => guides.find((g) => g.slug === slug);
