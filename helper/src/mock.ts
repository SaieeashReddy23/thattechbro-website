// Canned replies for tests and local work without an API key (MOCK=1). Never used in production.
export function mockReply(text: string): { reply: string; offer_contact: boolean } {
  const t = text.toLowerCase();
  if (/(book|appointment|order|quote|call me|callback|price|cost|fee)/.test(t)) {
    return { reply: '[test reply] I can pass this on. Please leave your name and number below.', offer_contact: true };
  }
  if (/(sunday|open|timing|hours)/.test(t)) {
    return { reply: '[test reply] We are open on Sunday from 10 am to 1 pm.', offer_contact: false };
  }
  return { reply: '[test reply] Thanks for your question. Here is a short answer.', offer_contact: false };
}
