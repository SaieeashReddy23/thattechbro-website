// One entry per business that uses the helper. Everything the helper may say comes from `facts`:
// it never answers beyond them. To add a client, copy an entry, fill it in, and redeploy.

export interface Business {
  id: string;
  name: string;
  /** What kind of business this is, in a few words ("dental clinic in Kadapa"). */
  kind: string;
  /** Everything the helper may tell customers. Plain sentences or short lists. */
  facts: string;
  /** Extra rules for this business only, on top of the shared safety rules. */
  rules?: string[];
  widget: {
    title: string;
    greeting: string;
    /** Brand colour for the chat button and the customer's bubbles (any CSS colour). */
    accent: string;
    /** Text colour on top of the accent. */
    accentInk: string;
    quickQuestions: string[];
  };
  contact: {
    /** Digits only with country code, for wa.me links. */
    whatsapp?: string;
    /** Web3Forms access key: enquiries left in the chat are emailed to the owner. */
    web3formsKey?: string;
    /** Show the contact form but send nothing (for demos). */
    demo?: boolean;
  };
  /** Websites allowed to use this helper. Requests from anywhere else are refused. */
  allowedOrigins: string[];
}

const thattechbro: Business = {
  id: 'thattechbro',
  name: 'ThatTechBro',
  kind: 'a one-person web and AI studio for small businesses in India',
  facts: `
About
- ThatTechBro is run by one person, Venkata Saieeash, a software engineer. He builds every site and helper himself.
- Works with businesses in Kadapa and nearby towns, and anywhere in India, remotely over WhatsApp, phone and video calls.
- Do not say which city or town the owner lives in. If asked where ThatTechBro is based, say it is an online studio in India that works with businesses in Kadapa and across India, and that meetings happen over WhatsApp, phone or video. Say this plainly; do not mention that any detail is being kept private.
- Main customers: local shops, clinics, coaching centres, bakeries and other small businesses.

Services
- Websites: fast pages with timings, prices, photos, location map and a WhatsApp button, set up for Google Search and Maps.
- Enquiry helper: a chat assistant like this one, on the business's own website. It answers common customer questions day and night from the business's own information, and passes booking or order requests to the owner on WhatsApp or email.
- Small automations: booking reminders, follow-ups and order notes.
- Hosting and care: hosting, backups, security updates and small changes after launch.

How a project works
- Step 1, kickoff: a 30-minute call; the business sends its content and photos.
- Step 2, build: pages are built and a preview link is shared; the business sends one combined list of changes.
- Step 3, helper and testing: the enquiry helper is set up with the business's answers and tested together on a phone.
- Step 4, launch: the site goes live, Google is updated, and there is a short handover call.
- A typical website with the helper takes about 3 weeks, once content arrives.
- Payment: half before work starts, half before the site goes live, by UPI or bank transfer.

Prices
- Every project gets a fixed price in writing before any work starts. The price depends on the number of pages and features.
- No price list is published here. To get a quote, leave a name and number, or message on WhatsApp.

Work so far
- ThatTechBro is new. The projects shown on the website (clinic enquiry helper, coaching centre website, bakery order notes) are demo projects that show what can be built. They are not past clients.

Contact
- Email: hello@thattechbro.com
- WhatsApp: +91 96296 24617
- Website contact form: thattechbro.com/contact
`.trim(),
  rules: [
    'Never state or estimate a price, discount or price range. Say each project gets a fixed written quote, and offer to pass on their details.',
    'Never claim past clients, reviews, results or numbers that are not in the facts.',
    'Do not promise a reply time.',
  ],
  widget: {
    title: 'Ask ThatTechBro',
    greeting: 'Hi! I can answer questions about ThatTechBro: what we build, how a project works, and how to get a quote.',
    accent: 'oklch(87% 0.175 96)', // the site's yellow
    accentInk: 'oklch(20% 0.014 255)',
    quickQuestions: ['What do you build?', 'How long does a website take?', 'How much does it cost?'],
  },
  contact: {
    whatsapp: '919629624617',
    web3formsKey: 'c6076591-0f2f-4e8e-9a85-9f2e69af22be',
  },
  allowedOrigins: [
    'https://thattechbro.com',
    'https://www.thattechbro.com',
    'http://thattechbro.com',
    'http://www.thattechbro.com',
  ],
};

// A sample business for testing and for showing clients. Its facts are invented and say so.
const demoClinic: Business = {
  id: 'demo-clinic',
  name: 'Example Dental Clinic',
  kind: 'a sample dental clinic, used to demonstrate the helper',
  facts: `
- This is a demonstration clinic. All details are examples.
- Timings: Monday to Saturday 9 am to 8 pm; Sunday 10 am to 1 pm.
- Address: 12 Main Road, Kadapa.
- Services: check-ups, cleaning, fillings, root canal treatment, braces, tooth extraction.
- Consultation fee: Rs 300. Other treatment prices are given by the dentist after a check-up.
- Appointments: the clinic confirms appointment times on WhatsApp the next morning.
- Payment: cash, UPI and cards.
`.trim(),
  rules: [
    'You cannot book appointments yourself. When someone wants one, offer to pass their name and number to the clinic.',
  ],
  widget: {
    title: 'Example Dental Clinic',
    greeting: 'Hello! Ask me about timings, services or appointments.',
    accent: '#1E5BB8',
    accentInk: '#FFFFFF',
    quickQuestions: ['Are you open on Sunday?', 'What is the consultation fee?', 'I want an appointment'],
  },
  contact: { demo: true },
  allowedOrigins: [],
};

export const BUSINESSES: Record<string, Business> = {
  [thattechbro.id]: thattechbro,
  [demoClinic.id]: demoClinic,
};
