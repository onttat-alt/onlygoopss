const MAX_NAME = 40;
const MAX_MESSAGE = 500;
const MIN_FILL_MS = 4000;
const COOLDOWN_MS = 10 * 60 * 1000;
const LAST_SENT_KEY = 'guestbook-last-sent';

const LINKISH = /https?:\/\/|www\.|\b[\w-]+\.(com|net|org|io|ru|xyz|co|me|ly|gg|app|info|biz|top|site|link)\b|<[^>]*>|\[url|@[\w.-]+\.[a-z]{2,}/i;

const form = document.querySelector('#note-form');
const nameInput = form.elements.name;
const messageInput = form.elements.message;
const status = form.querySelector('.status');
const counter = form.querySelector('#count');
const loadedAt = Date.now();

function getCfg() {
  return window.ONLYGOOPS_CONFIG || {};
}

function hasSlur(text) {
  if (typeof window.SlurFilter?.test === 'function') {
    return window.SlurFilter.test(text);
  }
  return false;
}

function renderEntries() {
  const list = document.querySelector('#entries');
  const entries = (window.GUESTBOOK ?? []).filter((e) => e?.name && e?.message);

  document.querySelector('#entry-count').textContent = entries.length;
  if (!entries.length) return;

  list.replaceChildren(...entries.map(({ name, message, date }) => {
    const el = document.createElement('article');
    el.className = 'entry';
    el.innerHTML = '<p></p><footer><b></b><time class="muted small"></time></footer>';
    el.querySelector('p').textContent = String(message).slice(0, MAX_MESSAGE);
    el.querySelector('b').textContent = String(name).slice(0, MAX_NAME);
    el.querySelector('time').textContent = date ?? '';
    return el;
  }));
}

const clean = (s) => s
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‏‪-‮⁠-⁤﻿]/g, '')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

function setStatus(text, ok = false) {
  status.textContent = text;
  status.className = `status ${ok ? 'ok' : 'err'}`;
}

function validate(name, message) {
  const sinceLast = Date.now() - Number(localStorage.getItem(LAST_SENT_KEY) ?? 0);
  const cfg = getCfg();

  if (Date.now() - loadedAt < MIN_FILL_MS) return 'Slow down a sec and try again.';
  if (sinceLast < COOLDOWN_MS) return `You just sent one. Try again in ${Math.ceil((COOLDOWN_MS - sinceLast) / 60000)} min.`;
  if (name.length < 2) return 'Add a name.';
  if (message.length < 3) return 'That message is a bit short.';
  if (name.length > MAX_NAME || message.length > MAX_MESSAGE) return 'That’s too long.';
  if (LINKISH.test(name) || LINKISH.test(message)) return 'No links or emails, sorry.';
  if (hasSlur(name) || hasSlur(message)) return 'Your message has language that isn’t allowed here.';
  if (!cfg.web3formsKey) return 'The guestbook isn’t set up yet.';
  return null;
}

async function send(name, message) {
  const cfg = getCfg();
  const date = new Date().toISOString().slice(0, 10);

  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: cfg.web3formsKey,
      subject: `Guestbook: ${name}`,
      from_name: 'OnlyGoops',
      name,
      message,
      paste_this: `  { name: ${JSON.stringify(name)}, message: ${JSON.stringify(message)}, date: ${JSON.stringify(date)} },`,
      botcheck: false,
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) throw new Error(body.message ?? `HTTP ${res.status}`);

  // GitHub Issue otomatik acma (token tanimliysa)
  if (cfg.githubToken && cfg.githubRepo) {
    await fetch(`https://api.github.com/repos/${cfg.githubRepo}/issues`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.githubToken}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: `Guestbook: ${name}`,
        body: `**Name:** ${name}\n**Date:** ${date}\n\n**Message:**\n${message}`,
        labels: ['guestbook'],
      }),
    }).catch((err) => console.warn('GitHub issue creation failed:', err));
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  if (form.elements.website.value || form.elements.botcheck.checked) {
    form.reset();
    setStatus('Thanks! Your note was sent.', true);
    return;
  }

  const name = clean(nameInput.value);
  const message = clean(messageInput.value);
  const error = validate(name, message);
  if (error) {
    setStatus(error);
    return;
  }

  const button = form.querySelector('button[type=submit]');
  button.disabled = true;
  status.textContent = 'Sending…';
  status.className = 'status';

  try {
    await send(name, message);
    localStorage.setItem(LAST_SENT_KEY, Date.now());
    form.reset();
    setStatus('Sent! It’ll show up here once it’s approved.', true);
  } catch (err) {
    console.error(err);
    setStatus('Couldn’t send that right now. Try again later.');
  } finally {
    button.disabled = false;
    counter.textContent = `${messageInput.value.length}/${MAX_MESSAGE}`;
  }
});

nameInput.maxLength = MAX_NAME;
messageInput.maxLength = MAX_MESSAGE;
messageInput.addEventListener('input', () => {
  counter.textContent = `${messageInput.value.length}/${MAX_MESSAGE}`;
});

renderEntries();