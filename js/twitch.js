// Twitch embeds only load over https and need the page's hostname as `parent`.
const embeddable = location.protocol === 'https:';
const parent = encodeURIComponent(location.hostname);

// Accepts the links Twitch's "Share" button gives you:
//   https://clips.twitch.tv/SlugHere
//   https://www.twitch.tv/goopyb/clip/SlugHere
const CLIP_URL = /^https:\/\/(?:clips\.twitch\.tv\/|(?:www\.|m\.)?twitch\.tv\/\w+\/clip\/)([\w-]+)/;

function embed(src, title) {
  const frame = document.createElement('iframe');
  frame.src = src;
  frame.title = title;
  frame.loading = 'lazy';
  frame.allowFullscreen = true;
  return frame;
}

function clipCard({ slug, url, title }) {
  const card = document.createElement('article');
  card.className = 'card clip';
  card.innerHTML = `
    <div class="ph"></div>
    <div class="clip-body">
      <h3></h3>
      <a class="social" target="_blank" rel="noopener">Watch on Twitch</a>
    </div>`;
  card.querySelector('h3').textContent = title || 'Clip';
  card.querySelector('a').href = url;
  if (embeddable) {
    card.querySelector('.ph').append(
      embed(`https://clips.twitch.tv/embed?clip=${slug}&parent=${parent}&autoplay=false`, title || 'Twitch clip'),
    );
  }
  return card;
}

if (embeddable && /^\w{3,25}$/.test(SITE.twitch)) {
  document.querySelector('#player').append(
    embed(`https://player.twitch.tv/?channel=${SITE.twitch}&parent=${parent}&muted=true&autoplay=false`, `${SITE.twitch} on Twitch`),
  );
}

const clips = (window.CLIPS ?? [])
  .map(({ url, title }) => {
    const slug = url?.match(CLIP_URL)?.[1];
    return slug && { slug, url, title };
  })
  .filter(Boolean);

if (clips.length) {
  document.querySelector('#clips').replaceChildren(...clips.map(clipCard));
}
