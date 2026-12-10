# Enquiry helper

The chat box ThatTechBro puts on client websites. It answers customer questions from each business's own facts, using Claude Haiku 5.5. When someone wants to book, order or get a quote, it shows a short form (emailed to the owner through Web3Forms) and a WhatsApp button.

One server runs it for every client: a Cloudflare Worker (free plan).

## Files

| File | What it is |
|---|---|
| `src/businesses.ts` | One entry per business: its facts, rules, colours, contact details and allowed websites. **This is where client work happens.** |
| `src/prompt.ts` | The instructions every helper follows (answer only from the facts, safety rules, when to offer contact). |
| `src/index.ts` | The server: checks the website, limits each visitor to 10 messages a minute, asks Claude, returns `{ reply, offer_contact }`. |
| `public/widget.js` | The chat box. A business adds it with one line. |
| `public/demo.html` | A sample clinic page for showing clients. |
| `tests/` | Browser tests (no AI calls, free). `npm test` |
| `evals/check-answers.mjs` | Answer-quality check with the real AI. `npm run check-answers -- <helper address>` |

## Going live (one time)

1. **Cloudflare account.** Sign up free at cloudflare.com, then in this folder run:
   ```bash
   npx wrangler login
   ```
2. **Claude API key.** At console.anthropic.com: create an account, add a small amount of credit, set a **monthly spend limit** (₹500 is plenty to start), and create an API key.
3. **Give the key to the server.** Run this and paste the key when it asks (it is stored encrypted at Cloudflare, never in the code):
   ```bash
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
4. **Deploy.**
   ```bash
   npm run deploy
   ```
   It prints the helper's address, like `https://ttb-helper.<your-name>.workers.dev`.
5. **Check the answers.**
   ```bash
   npm run check-answers -- https://ttb-helper.<your-name>.workers.dev
   ```
6. **Turn it on for thattechbro.com.** Put that address in `helperUrl` in `../src/site.ts`, then commit and push.

Open `https://ttb-helper.<your-name>.workers.dev/demo.html` to try the sample clinic.

## Adding a client

1. Copy the `demoClinic` entry in `src/businesses.ts`. Fill in the facts from the client's answers: timings, address, services, prices they are happy to publish, booking process, payment methods. Add rules for anything the helper must never say.
2. Put their website address(es) in `allowedOrigins`, their WhatsApp number in `contact.whatsapp`, and a Web3Forms key made with **their** email in `contact.web3formsKey`.
3. `npm run deploy`, then add this line to their site, before `</body>`:
   ```html
   <script src="https://ttb-helper.<your-name>.workers.dev/widget.js" data-business="<their id>" async></script>
   ```
4. Try 10 to 15 of their customers' real questions together with the client before launch.

## Working on it locally

`.dev.vars` (not in git) holds local settings. With `MOCK=1` the helper gives canned `[test reply]` answers and costs nothing:

```bash
npm run dev
```

Open http://127.0.0.1:8787/demo.html. To try the real AI locally, remove `MOCK=1` and add `ANTHROPIC_API_KEY=...` to `.dev.vars`.

## Running costs

Each answer is about 2,000 tokens in and 150 out: roughly ₹0.03. A busy small business with 1,000 messages a month costs about ₹30 to ₹50. Cloudflare's free plan covers 100,000 requests a day.

## Logs

```bash
npx wrangler tail
```
