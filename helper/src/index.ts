// The enquiry helper's server: one Cloudflare Worker for every business.
//   GET  /api/config?b=<id>  the chat box's settings for one business (public)
//   POST /api/chat           { business, messages } -> { reply, offer_contact }
// The chat box itself (widget.js) and a test page are served as static files from /public.
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import { z } from 'zod';
import { BUSINESSES, type Business } from './businesses';
import { nowLine, systemPrompt } from './prompt';
import { mockReply } from './mock';

export interface Env {
  OPENAI_API_KEY?: string;
  /** Optional: a different OpenAI model than the default. */
  OPENAI_MODEL?: string;
  /** "1" answers from canned replies, with no AI call. For tests and local work only. */
  MOCK?: string;
  /** Comma-separated origins allowed for every business, such as local dev servers. */
  EXTRA_ORIGINS?: string;
  CHAT_LIMIT?: RateLimit;
}

const DEFAULT_MODEL = 'gpt-6-luna'; // OpenAI's smallest, cheapest current model
const MAX_TURNS = 16; // messages kept from the conversation
const MAX_CHARS = 600; // per customer message

const Reply = z.object({
  reply: z.string(),
  offer_contact: z.boolean(),
});

const ChatRequest = z.object({
  business: z.string().max(64),
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().min(1).max(MAX_CHARS * 2),
  })).min(1).max(40),
});

const FALLBACK = "Sorry, I can't answer right now. Please leave your name and number below, and we'll get back to you.";

function allowedOrigin(req: Request, b: Business, env: Env): string | null {
  const origin = req.headers.get('Origin');
  if (!origin) return null;
  if (origin === new URL(req.url).origin) return origin; // the helper's own demo page
  const extra = (env.EXTRA_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return b.allowedOrigins.includes(origin) || extra.includes(origin) ? origin : null;
}

function json(body: unknown, status = 200, origin?: string | null): Response {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function publicConfig(b: Business) {
  return {
    id: b.id,
    name: b.name,
    ...b.widget,
    whatsapp: b.contact.whatsapp ?? null,
    leadForm: Boolean(b.contact.web3formsKey || b.contact.demo),
    demo: Boolean(b.contact.demo),
    web3formsKey: b.contact.web3formsKey ?? null, // Web3Forms keys are made to be public
  };
}

async function askAI(env: Env, b: Business, messages: { role: 'user' | 'assistant'; content: string }[]) {
  const client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  const response = await client.responses.parse({
    model: env.OPENAI_MODEL || DEFAULT_MODEL,
    // The instructions stay the same between requests, so OpenAI can reuse them at a lower price.
    instructions: systemPrompt(b),
    input: [{ role: 'developer', content: nowLine() }, ...messages],
    text: { format: zodTextFormat(Reply, 'chat_reply') },
    reasoning: { effort: 'low' },
    max_output_tokens: 1024, // room for brief reasoning plus a short reply
    prompt_cache_key: `ttb-helper:${b.id}`,
    store: false, // don't keep customers' chats at OpenAI
  });
  const refused = response.output.some((o) => o.type === 'message' && o.content.some((c) => c.type === 'refusal'));
  if (refused) return { reply: "I can't help with that here. Please contact us directly.", offer_contact: true };
  const parsed = response.output_parsed;
  if (!parsed || !parsed.reply.trim()) return { reply: FALLBACK, offer_contact: true };
  return { reply: parsed.reply.trim(), offer_contact: parsed.offer_contact };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === '/api/config' && req.method === 'GET') {
      const b = BUSINESSES[url.searchParams.get('b') ?? ''];
      if (!b) return json({ error: 'unknown business' }, 404);
      // The settings are public. Browsers omit Origin on same-site GETs; other sites are still refused.
      const origin = allowedOrigin(req, b, env);
      if (req.headers.get('Origin') && !origin) return json({ error: 'origin not allowed' }, 403);
      return json(publicConfig(b), 200, origin);
    }

    if (url.pathname === '/api/chat') {
      if (req.method === 'OPTIONS') {
        // Preflight: allow any origin listed by any business; the POST itself checks the exact business.
        const origin = req.headers.get('Origin') ?? '';
        const ok = Object.values(BUSINESSES).some((b) => allowedOrigin(req, b, env));
        if (!ok) return new Response(null, { status: 403 });
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Allow-Methods': 'POST',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Max-Age': '86400',
            Vary: 'Origin',
          },
        });
      }
      if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);

      let body: z.infer<typeof ChatRequest>;
      try {
        body = ChatRequest.parse(await req.json());
      } catch {
        return json({ error: 'bad request' }, 400);
      }
      const b = BUSINESSES[body.business];
      if (!b) return json({ error: 'unknown business' }, 404);
      const origin = allowedOrigin(req, b, env);
      if (!origin) return json({ error: 'origin not allowed' }, 403);

      if (env.CHAT_LIMIT) {
        const ip = req.headers.get('CF-Connecting-IP') ?? 'local';
        const { success } = await env.CHAT_LIMIT.limit({ key: `${b.id}:${ip}` });
        if (!success) return json({ reply: 'You are sending messages very quickly. Please wait a minute and try again.', offer_contact: false }, 429, origin);
      }

      // Keep the latest turns, starting from a customer message, and trim very long ones.
      let messages = body.messages.slice(-MAX_TURNS).map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
      while (messages.length && messages[0].role !== 'user') messages = messages.slice(1);
      if (!messages.length || messages[messages.length - 1].role !== 'user') return json({ error: 'bad request' }, 400, origin);

      if (env.MOCK === '1') return json(mockReply(messages[messages.length - 1].content), 200, origin);
      if (!env.OPENAI_API_KEY) return json({ reply: FALLBACK, offer_contact: true }, 503, origin);

      try {
        return json(await askAI(env, b, messages), 200, origin);
      } catch (err) {
        console.error('chat failed', err instanceof OpenAI.APIError ? `${err.status} ${err.message}` : err);
        return json({ reply: FALLBACK, offer_contact: true }, 502, origin);
      }
    }

    return new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;
