/* ThatTechBro enquiry helper: the chat box.
 * Add to any page:
 *   <script src="https://<helper host>/widget.js" data-business="<id>" async></script>
 * Optional: data-open-button="<css selector>" makes any element on the page open the chat.
 * The page can also call window.TTBHelper.open().
 */
(() => {
  const script = document.currentScript;
  if (!script || window.TTBHelper) return;
  const BUSINESS = script.dataset.business;
  const API = new URL(script.src).origin;
  const STORE = `ttb-helper:${BUSINESS}`;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const css = `
:host { all: initial; font-family: inherit; color-scheme: light; }
* { box-sizing: border-box; }
button, input, textarea { font: inherit; }
.launch { position: fixed; right: 20px; bottom: 20px; z-index: 2147483000; display: inline-flex; align-items: center; gap: 10px; min-height: 52px; padding: 0 20px 0 16px; border: 0; border-radius: 999px; background: var(--accent); color: var(--ink); font-weight: 600; font-size: 15px; cursor: pointer; box-shadow: 0 10px 30px -10px rgb(0 0 0 / .45); transition: transform 160ms cubic-bezier(.16,1,.3,1), opacity 160ms; }
.launch svg { width: 22px; height: 22px; }
.launch:hover { transform: translateY(-2px); }
.launch:active { transform: scale(.97); }
.launch:focus-visible, .x:focus-visible, .chip:focus-visible, .send:focus-visible, .btn:focus-visible, input:focus-visible, textarea:focus-visible { outline: 2px solid #2563EB; outline-offset: 2px; }
.launch[aria-expanded="true"] { opacity: 0; pointer-events: none; transform: scale(.9); }
.panel { position: fixed; right: 20px; bottom: 20px; z-index: 2147483001; width: min(380px, calc(100vw - 24px)); height: min(600px, calc(100dvh - 40px)); display: flex; flex-direction: column; overflow: hidden; border-radius: 18px; background: #FFFFFF; color: #111827; box-shadow: 0 24px 60px -12px rgb(0 0 0 / .35), 0 0 0 1px rgb(0 0 0 / .06); transform-origin: 100% 100%; animation: open 220ms cubic-bezier(.16,1,.3,1); }
.panel[hidden] { display: none; }
@keyframes open { from { opacity: 0; transform: translateY(8px) scale(.97); } }
.head { display: flex; align-items: center; gap: 12px; padding: 14px 14px 12px 18px; background: var(--accent); color: var(--ink); }
.head h2 { margin: 0; font-size: 16px; font-weight: 600; line-height: 1.2; }
.head p { margin: 2px 0 0; font-size: 12px; opacity: .8; }
.head > div { flex: 1; min-width: 0; }
.x { display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: 10px; background: transparent; color: inherit; cursor: pointer; }
.x:hover { background: rgb(255 255 255 / .15); }
.x svg { width: 18px; height: 18px; }
.log { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 10px; background: #F8F7F4; overscroll-behavior: contain; }
.msg { max-width: 85%; padding: 10px 14px; border-radius: 16px; font-size: 15px; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; animation: pop 220ms cubic-bezier(.16,1,.3,1) both; }
.msg.bot { align-self: flex-start; background: #FFFFFF; border: 1px solid #E7E5E0; border-bottom-left-radius: 4px; transform-origin: 0 100%; }
.msg.me { align-self: flex-end; background: var(--accent); color: var(--ink); border-bottom-right-radius: 4px; transform-origin: 100% 100%; }
@keyframes pop { from { opacity: 0; transform: translateY(6px) scale(.97); } }
.typing { display: inline-flex; gap: 5px; align-items: center; padding: 14px 16px; }
.typing i { width: 7px; height: 7px; border-radius: 50%; background: #6B7280; opacity: .35; animation: dot 900ms ease-in-out infinite; }
.typing i:nth-child(2) { animation-delay: 150ms; } .typing i:nth-child(3) { animation-delay: 300ms; }
@keyframes dot { 50% { opacity: .9; transform: translateY(-3px); } }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip { min-height: 36px; padding: 0 14px; border: 1px solid #D6D3CD; border-radius: 999px; background: #FFFFFF; color: #111827; font-size: 14px; cursor: pointer; }
.chip:hover { background: #F1EFEA; }
.card { align-self: stretch; display: grid; gap: 10px; padding: 14px; border: 1px solid #E7E5E0; border-radius: 14px; background: #FFFFFF; animation: pop 220ms cubic-bezier(.16,1,.3,1) both; }
.card h3 { margin: 0; font-size: 15px; font-weight: 600; }
.card label { display: grid; gap: 4px; font-size: 13px; color: #374151; }
.card input, .card textarea { width: 100%; min-height: 42px; padding: 8px 12px; border: 1px solid #D6D3CD; border-radius: 10px; background: #FFFFFF; color: #111827; font-size: 16px; }
.card textarea { min-height: 64px; resize: vertical; }
.card .note { margin: 0; font-size: 12px; color: #6B7280; }
.card .err { margin: 0; font-size: 13px; color: #B91C1C; }
.row { display: flex; flex-wrap: wrap; gap: 8px; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 42px; padding: 0 16px; border: 0; border-radius: 10px; background: var(--accent); color: var(--ink); font-weight: 600; font-size: 14px; text-decoration: none; cursor: pointer; }
.btn.alt { background: #FFFFFF; color: #111827; border: 1px solid #D6D3CD; }
.btn:active { transform: scale(.97); }
.btn[disabled] { opacity: .6; cursor: progress; }
.foot { display: flex; gap: 8px; padding: 10px; border-top: 1px solid #E7E5E0; background: #FFFFFF; }
.foot textarea { flex: 1; min-height: 44px; max-height: 120px; padding: 11px 14px; border: 1px solid #D6D3CD; border-radius: 12px; resize: none; font-size: 16px; line-height: 1.4; color: #111827; background: #FFFFFF; }
.send { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 12px; background: var(--accent); color: var(--ink); cursor: pointer; }
.send[disabled] { opacity: .5; cursor: default; }
.send svg { width: 20px; height: 20px; }
.legal { margin: 0; padding: 0 12px 10px; font-size: 11px; color: #6B7280; background: #FFFFFF; }
.vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (max-width: 480px) { .panel { right: 0; bottom: 0; width: 100vw; height: min(100dvh, 640px); border-radius: 18px 18px 0 0; } .launch { right: 14px; bottom: 14px; } }
@media (hover: none) { .launch:hover { transform: none; } }
@media (prefers-reduced-motion: reduce) { .panel, .msg, .card { animation: none; } .typing i { animation: none; opacity: .6; } .launch { transition: none; } }
`;

  const icon = {
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  };

  const el = (tag, attrs = {}, html) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'text') n.textContent = v; else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
    }
    if (html) n.innerHTML = html;
    return n;
  };

  // Conversation survives page changes within the visit.
  const load = () => { try { return JSON.parse(sessionStorage.getItem(STORE)) || { messages: [], open: false, sent: false }; } catch { return { messages: [], open: false, sent: false }; } };
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private mode */ } };
  const state = load();

  let cfg = null;
  let busy = false;
  let host, root, launch, panel, log, input, sendBtn, live;

  async function start() {
    try {
      const r = await fetch(`${API}/api/config?b=${encodeURIComponent(BUSINESS)}`);
      if (!r.ok) throw new Error(`config ${r.status}`);
      cfg = await r.json();
    } catch (e) {
      console.warn('[helper] not loaded:', e.message);
      return; // the page works as before without the chat box
    }
    build();
    // Reopen on the next page only where it doesn't cover the whole screen.
    if (state.open && matchMedia('(min-width: 481px)').matches) open(false);
  }

  function build() {
    host = el('div', { id: 'ttb-helper' });
    host.style.cssText = 'position:relative;z-index:2147483000';
    root = host.attachShadow({ mode: 'open' });
    root.append(el('style', {}, css));
    host.style.setProperty('--accent', cfg.accent);
    host.style.setProperty('--ink', cfg.accentInk);

    launch = el('button', { class: 'launch', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'ttb-panel' }, `${icon.chat}<span>${escapeHtml(cfg.title)}</span>`);
    launch.addEventListener('click', () => open(true));

    panel = el('section', { class: 'panel', id: 'ttb-panel', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'ttb-title', hidden: true });
    const head = el('header', { class: 'head' });
    const titles = el('div');
    titles.append(el('h2', { id: 'ttb-title', text: cfg.title }), el('p', { text: 'Automated assistant. Answers come from this business’s own information.' }));
    const x = el('button', { class: 'x', type: 'button', 'aria-label': 'Close chat' }, icon.close);
    x.addEventListener('click', close);
    head.append(titles, x);

    log = el('div', { class: 'log' });
    live = el('div', { class: 'vh', 'aria-live': 'polite' });

    const form = el('form', { class: 'foot' });
    input = el('textarea', { rows: '1', placeholder: 'Type your question…', 'aria-label': 'Your message', maxlength: '600' });
    sendBtn = el('button', { class: 'send', type: 'submit', 'aria-label': 'Send' }, icon.send);
    form.append(input, sendBtn);
    form.addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input.value); } });
    input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 120)}px`; });

    const legal = el('p', { class: 'legal', text: 'Please don’t share Aadhaar, bank or card details here.' });
    panel.append(head, log, live, form, legal);
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    root.append(launch, panel);
    document.body.append(host);
    render();
  }

  function render() {
    log.replaceChildren();
    addBubble('bot', cfg.greeting, false);
    state.messages.forEach((m) => addBubble(m.role === 'user' ? 'me' : 'bot', m.content, false));
    if (!state.messages.length && cfg.quickQuestions?.length) {
      const chips = el('div', { class: 'chips' });
      cfg.quickQuestions.forEach((q) => {
        const c = el('button', { class: 'chip', type: 'button', text: q });
        c.addEventListener('click', () => send(q));
        chips.append(c);
      });
      log.append(chips);
    }
    if (state.offer && !state.sent) contactCard();
    scroll();
  }

  function addBubble(who, text, announce = true) {
    const b = el('div', { class: `msg ${who}`, text });
    log.append(b);
    if (announce && who === 'bot') live.textContent = text;
    scroll();
    return b;
  }

  const scroll = () => { log.scrollTop = log.scrollHeight; };

  function open(focus) {
    panel.hidden = false;
    launch.setAttribute('aria-expanded', 'true');
    state.open = true; save();
    scroll();
    if (focus) input.focus();
  }

  function close() {
    panel.hidden = true;
    launch.setAttribute('aria-expanded', 'false');
    state.open = false; save();
    launch.focus();
  }

  async function send(raw) {
    const text = raw.trim().slice(0, 600);
    if (!text || busy) return;
    busy = true; sendBtn.disabled = true;
    input.value = ''; input.style.height = 'auto';
    log.querySelector('.chips')?.remove();
    log.querySelector('.card')?.remove();
    state.messages.push({ role: 'user', content: text });
    state.offer = false; save();
    addBubble('me', text);
    const typing = el('div', { class: 'msg bot typing', 'aria-hidden': 'true' }, '<i></i><i></i><i></i>');
    log.append(typing); scroll();
    let data;
    try {
      const r = await fetch(`${API}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ business: BUSINESS, messages: state.messages }),
      });
      data = await r.json();
      if (!data.reply) throw new Error('empty');
    } catch {
      data = { reply: 'Sorry, I couldn’t answer just now. You can leave your number below and we’ll get back to you.', offer_contact: true };
    }
    if (!reduce) await new Promise((res) => setTimeout(res, 250));
    typing.remove();
    state.messages.push({ role: 'assistant', content: data.reply });
    state.offer = Boolean(data.offer_contact);
    save();
    addBubble('bot', data.reply);
    if (state.offer && !state.sent) contactCard();
    busy = false; sendBtn.disabled = false;
  }

  function lastQuestion() {
    return [...state.messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  }

  function whatsappLink(name) {
    const msg = `Hi ${cfg.name}, ${name ? `this is ${name}. ` : ''}I was asking on your website: ${lastQuestion()}`;
    return `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(msg)}`;
  }

  function contactCard() {
    log.querySelector('.card')?.remove();
    const card = el('form', { class: 'card', novalidate: true });
    card.append(el('h3', { text: `Leave your details for ${cfg.name}` }));
    if (cfg.leadForm) {
      const name = el('input', { name: 'name', autocomplete: 'name', required: true });
      const phone = el('input', { name: 'phone', type: 'tel', inputmode: 'tel', autocomplete: 'tel', required: true, placeholder: '10-digit mobile number' });
      const l1 = el('label', { text: 'Your name' }); l1.append(name);
      const l2 = el('label', { text: 'Phone or WhatsApp number' }); l2.append(phone);
      const err = el('p', { class: 'err', role: 'alert' });
      const row = el('div', { class: 'row' });
      const submit = el('button', { class: 'btn', type: 'submit', text: 'Send my details' });
      row.append(submit);
      if (cfg.whatsapp) row.append(waButton('', 'alt'));
      card.append(l1, l2, err, row, el('p', { class: 'note', text: `${cfg.name} will use these details only to reply to you.` }));
      card.addEventListener('submit', async (e) => {
        e.preventDefault();
        const digits = phone.value.replace(/\D/g, '');
        if (!name.value.trim()) { err.textContent = 'Please add your name.'; name.focus(); return; }
        if (digits.length < 10 || digits.length > 13) { err.textContent = 'Please add a valid phone number.'; phone.focus(); return; }
        err.textContent = ''; submit.disabled = true; submit.textContent = 'Sending…';
        if (cfg.demo) {
          state.sent = true; save();
          card.remove();
          addBubble('bot', `Thanks, ${name.value.trim()}. (Demo: on a real site, ${cfg.name} would now get your details and this chat by email.)`);
          return;
        }
        const transcript = state.messages.map((m) => `${m.role === 'user' ? 'Customer' : 'Helper'}: ${m.content}`).join('\n');
        const fd = new FormData();
        fd.append('access_key', cfg.web3formsKey);
        fd.append('subject', `New enquiry from the website chat: ${name.value.trim()}`);
        fd.append('from_name', `${cfg.name} website chat`);
        fd.append('Name', name.value.trim());
        fd.append('Phone', phone.value.trim());
        fd.append('Question', lastQuestion());
        fd.append('Page', location.href);
        fd.append('Chat', transcript);
        try {
          const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
          const d = await r.json();
          if (!d.success) throw new Error(d.message);
          state.sent = true; save();
          card.remove();
          addBubble('bot', `Thanks, ${name.value.trim()}. ${cfg.name} has your details and will get back to you.`);
        } catch {
          submit.disabled = false; submit.textContent = 'Send my details';
          err.textContent = cfg.whatsapp ? 'That didn’t go through. Please try again, or message on WhatsApp.' : 'That didn’t go through. Please try again.';
        }
      });
    } else if (cfg.whatsapp) {
      card.append(el('p', { class: 'note', text: 'Message us on WhatsApp and we’ll reply there.' }), waButton('', ''));
    } else {
      return;
    }
    log.append(card);
    scroll();
  }

  function waButton(name, kind) {
    return el('a', { class: `btn ${kind}`, href: whatsappLink(name), target: '_blank', rel: 'noopener', text: 'Message on WhatsApp' });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  window.TTBHelper = { open: () => cfg && open(true) };
  if (script.dataset.openButton) {
    document.addEventListener('click', (e) => {
      if (e.target.closest?.(script.dataset.openButton)) { e.preventDefault(); window.TTBHelper.open(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
