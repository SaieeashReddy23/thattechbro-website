// The demo chat: a quick reply adds the customer's choice and the helper's note.
document.querySelectorAll('.replies').forEach((box) => {
  box.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip || box.dataset.done) return;
    box.dataset.done = '1';
    box.querySelectorAll('.chip').forEach((c) => { c.disabled = c !== chip; });
    chip.setAttribute('aria-pressed', 'true');
    const them = document.createElement('p');
    them.className = 'bubble bubble--them';
    them.textContent = chip.textContent;
    const bot = document.createElement('p');
    bot.className = 'bubble bubble--bot';
    bot.textContent = box.dataset.reply;
    box.after(them, bot);
  });
});

// The enquiry form: validates, and says plainly that nothing is sent until it is connected.
document.querySelectorAll('form[data-endpoint]').forEach((form) => {
  const help = form.querySelector('[aria-live]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = [...form.querySelectorAll('input[required]')];
    fields.forEach((f) => f.toggleAttribute('aria-invalid', !f.value.trim()));
    const bad = fields.find((f) => !f.value.trim());
    if (bad) { help.textContent = 'Please fill in your name, business and a way to reach you.'; bad.focus(); return; }
    if (!form.dataset.endpoint) { help.textContent = 'Nothing was sent: this form is not connected yet. Email hello@thattechbro.com instead.'; return; }
    const btn = form.querySelector('button[type="submit"]');
    btn.setAttribute('aria-busy', 'true');
    fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then((r) => { help.textContent = r.ok ? 'Thanks. Your enquiry reached ThatTechBro; expect a reply within a day.' : 'That did not go through. Try again, or email hello@thattechbro.com.'; if (r.ok) form.reset(); })
      .catch(() => { help.textContent = 'That did not go through. Try again, or email hello@thattechbro.com.'; })
      .finally(() => btn.removeAttribute('aria-busy'));
  });
});
