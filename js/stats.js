// Shown when there's no API key or the API is down. Update by hand.
const MANUAL = {
  title: 'Goopy',
  subscribers: 25_800,
  views: null,
  videos: null,
  createdAt: null,
  updatedAt: '2026-11-23',
};

const CACHE_KEY = 'yt-stats';
const CACHE_MS = 30 * 60 * 1000; // API quota is 10k units/day, no need to hammer it
const MILESTONES = [100, 500, 1e3, 2.5e3, 5e3, 1e4, 2.5e4, 5e4, 7.5e4, 1e5, 2.5e5, 5e5, 1e6, 2.5e6, 5e6, 1e7];

const $ = (sel) => document.querySelector(sel);
const full = (n) => (Number.isFinite(n) ? n.toLocaleString('en-US') : '–');
const short = (n) => (Number.isFinite(n)
  ? new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
  : '–');
const date = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const isYoutubeId = (id) => /^[\w-]{11}$/.test(id);

async function yt(endpoint, params) {
  const qs = new URLSearchParams({ ...params, key: SITE.youtubeApiKey });
  const res = await fetch(`https://www.googleapis.com/youtube/v3/${endpoint}?${qs}`);
  if (!res.ok) throw new Error(`YouTube API ${endpoint}: ${res.status}`);
  return res.json();
}

async function fetchStats() {
  const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
  if (cached?.handle === SITE.youtube && Date.now() - cached.fetchedAt < CACHE_MS) return cached;

  const { items: [channel] = [] } = await yt('channels', {
    part: 'snippet,statistics,contentDetails',
    forHandle: SITE.youtube,
  });
  if (!channel) throw new Error(`No channel for @${SITE.youtube}`);

  const { snippet, statistics: s, contentDetails } = channel;
  const uploads = await yt('playlistItems', {
    part: 'contentDetails',
    playlistId: contentDetails.relatedPlaylists.uploads,
    maxResults: 6,
  });
  const ids = uploads.items.map((item) => item.contentDetails.videoId);
  const videos = ids.length ? (await yt('videos', { part: 'snippet,statistics', id: ids.join() })).items : [];

  const stats = {
    handle: SITE.youtube,
    fetchedAt: Date.now(),
    title: snippet.title,
    description: snippet.description,
    avatar: snippet.thumbnails.high?.url ?? snippet.thumbnails.default?.url,
    subscribers: s.hiddenSubscriberCount ? null : Number(s.subscriberCount),
    views: Number(s.viewCount),
    videos: Number(s.videoCount),
    createdAt: snippet.publishedAt,
    latest: videos.map((v) => ({
      id: v.id,
      title: v.snippet.title,
      publishedAt: v.snippet.publishedAt,
      thumb: v.snippet.thumbnails.medium?.url,
      views: Number(v.statistics.viewCount),
    })),
  };
  localStorage.setItem(CACHE_KEY, JSON.stringify(stats));
  return stats;
}

function countUp(el, value, format = full) {
  if (!Number.isFinite(value) || reduceMotion) {
    el.textContent = format(value);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / 1400);
    el.textContent = format(Math.round(value * (1 - (1 - t) ** 4)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function channelAge(createdAt) {
  const days = Math.floor((Date.now() - new Date(createdAt)) / 864e5);
  return days >= 365 ? `${(days / 365).toFixed(1)} years` : `${days} days`;
}

function renderMilestone(subs) {
  const next = MILESTONES.find((m) => m > subs) ?? subs * 2;
  const prev = MILESTONES.findLast((m) => m <= subs) ?? 0;
  const pct = Math.max(2, ((subs - prev) / (next - prev)) * 100);

  $('#milestone h2').textContent = `Next milestone: ${short(next)}`;
  $('#milestone p').textContent = `${full(next - subs)} to go`;
  requestAnimationFrame(() => { $('#milestone .progress div').style.width = `${pct}%`; });
  $('#milestone').hidden = false;
}

function videoCard(video) {
  const a = document.createElement('a');
  a.className = 'card video';
  a.href = `https://www.youtube.com/watch?v=${video.id}`;
  a.target = '_blank';
  a.rel = 'noopener';
  a.innerHTML = `
    <div class="ph"><img loading="lazy" alt="" referrerpolicy="no-referrer"></div>
    <div class="pad"><h3></h3><p class="muted small"></p></div>`;
  if (video.thumb?.startsWith('https://')) a.querySelector('img').src = video.thumb;
  else a.querySelector('img').remove();
  a.querySelector('h3').textContent = video.title;
  a.querySelector('p').textContent = `${short(video.views)} views · ${date(video.publishedAt)}`;
  return a;
}

function render(stats, live) {
  $('#channel-name').textContent = stats.title;
  if (stats.description) {
    const desc = stats.description.split('\n')[0];
    $('#channel-desc').textContent = desc.length > 200 ? `${desc.slice(0, 200)}…` : desc;
  }
  if (stats.avatar?.startsWith('https://')) {
    $('#channel-pic').innerHTML = `<img alt="" referrerpolicy="no-referrer" src="${encodeURI(stats.avatar)}">`;
  }

  countUp($('#subs'), stats.subscribers);
  countUp($('#views'), stats.views);
  countUp($('#videos'), stats.videos);
  countUp($('#avg'), stats.views && stats.videos ? Math.round(stats.views / stats.videos) : null);
  $('#age').textContent = stats.createdAt ? channelAge(stats.createdAt) : '–';

  if (stats.subscribers) renderMilestone(stats.subscribers);

  const latest = (stats.latest ?? []).filter((v) => isYoutubeId(v.id));
  if (latest.length) {
    $('#newest .ph').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${latest[0].id}"
      title="" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
    $('#newest iframe').title = latest[0].title;
    $('#latest .grid').replaceChildren(...latest.map(videoCard));
    $('#newest').hidden = false;
    $('#latest').hidden = false;
  }

  $('#source').textContent = live
    ? `Live from YouTube, updated ${new Date(stats.fetchedAt).toLocaleTimeString('en-US', { timeStyle: 'short' })}.`
    : `Last updated ${date(stats.updatedAt)}.`;
}

if (SITE.youtubeApiKey) {
  fetchStats()
    .then((stats) => render(stats, true))
    .catch((err) => {
      console.warn(err);
      render(MANUAL, false);
    });
} else {
  render(MANUAL, false);
}
