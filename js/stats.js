(async function () {
  const cfg = window.ONLYGOOPS_CONFIG || {};
  const apiKey = cfg.youtubeApiKey || cfg.apiKey;
  const handle = cfg.youtube || cfg.handle;
  if (!apiKey || !handle) return;

  const BASE = "https://www.googleapis.com/youtube/v3";
  const fmt = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
  const fullFmt = new Intl.NumberFormat("en");

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el && text != null) el.textContent = text;
  };

  function formatAge(isoDate) {
    const start = new Date(isoDate);
    const now = new Date();
    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    if (years <= 0) return `${Math.max(months, 1)} mo`;
    return months > 0 ? `${years}y ${months}m` : `${years}y`;
  }

  try {
    const chUrl = new URL(`${BASE}/channels`);
    chUrl.search = new URLSearchParams({
      part: "snippet,statistics,contentDetails",
      forHandle: handle,
      key: apiKey
    });

    const chRes = await fetch(chUrl);
    const chData = await chRes.json();
    if (chData.error) throw new Error(chData.error.message);

    const channel = chData.items && chData.items[0];
    if (!channel) throw new Error("Channel not found");

    const { snippet, statistics, contentDetails } = channel;
    const subs = Number(statistics.subscriberCount || 0);
    const views = Number(statistics.viewCount || 0);
    const videos = Number(statistics.videoCount || 0);
    const avgViews = videos > 0 ? Math.round(views / videos) : 0;

    setText("channel-name", snippet.title);
    setText("channel-desc", snippet.description);

    const avatarUrl =
      snippet.thumbnails?.high?.url ||
      snippet.thumbnails?.medium?.url ||
      snippet.thumbnails?.default?.url;
    if (avatarUrl) {
      const picWrap = document.getElementById("channel-pic");
      if (picWrap) {
        picWrap.classList.remove("ph");
        picWrap.innerHTML = `<img src="${avatarUrl}" alt="${snippet.title}">`;
      }
    }

    setText("subs", fmt.format(subs));
    setText("views", fmt.format(views));
    setText("videos", fullFmt.format(videos));
    setText("avg", fmt.format(avgViews));
    if (snippet.publishedAt) {
      setText("age", formatAge(snippet.publishedAt));
    }

    const step = cfg.milestoneStep || 10000;
    const prevGoal = Math.floor(subs / step) * step;
    const nextGoal = prevGoal + step;
    const pct = Math.min(100, Math.max(0, ((subs - prevGoal) / step) * 100));

    const milestoneEl = document.getElementById("milestone");
    if (milestoneEl) {
      milestoneEl.hidden = false;
      milestoneEl.querySelector("h2").textContent = `Next milestone: ${fmt.format(nextGoal)} subscribers`;
      milestoneEl.querySelector(".progress > div").style.width = `${pct.toFixed(1)}%`;
      milestoneEl.querySelector("p").textContent =
        `${fullFmt.format(Math.max(nextGoal - subs, 0))} more to go (${pct.toFixed(1)}% toward ${fmt.format(nextGoal)})`;
    }

    const uploadsId = contentDetails?.relatedPlaylists?.uploads;
    if (uploadsId) {
      const plUrl = new URL(`${BASE}/playlistItems`);
      plUrl.search = new URLSearchParams({
        part: "snippet",
        playlistId: uploadsId,
        maxResults: "7",
        key: apiKey
      });

      const plRes = await fetch(plUrl);
      const plData = await plRes.json();
      const items = (plData.items || []).filter(
        (item) => item.snippet?.resourceId?.videoId
      );

      if (items.length > 0) {
        const newestVidId = items[0].snippet.resourceId.videoId;
        const newestSec = document.getElementById("newest");
        if (newestSec) {
          newestSec.hidden = false;
          const playerBox = newestSec.querySelector(".player");
          playerBox.classList.remove("ph");
          playerBox.innerHTML = `
            <iframe
              src="https://www.youtube.com/embed/${newestVidId}"
              title="${items[0].snippet.title.replace(/"/g, "&quot;")}"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
              style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px"
            ></iframe>`;
        }

        const latestSec = document.getElementById("latest");
        if (latestSec) {
          latestSec.hidden = false;
          const grid = latestSec.querySelector(".grid");
          grid.innerHTML = items
            .slice(0, 6)
            .map((item) => {
              const vid = item.snippet.resourceId.videoId;
              const title = item.snippet.title;
              const thumb =
                item.snippet.thumbnails?.medium?.url ||
                item.snippet.thumbnails?.default?.url ||
                "";
              return `
                <a class="card" href="https://www.youtube.com/watch?v=${vid}" target="_blank" rel="noopener">
                  ${thumb ? `<img src="${thumb}" alt="" loading="lazy" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px">` : ""}
                  <p style="margin-top:8px;font-weight:700">${title}</p>
                </a>`;
            })
            .join("");
        }
      }
    }

    setText("source", "Live stats via YouTube Data API.");
  } catch (err) {
    console.error("Failed to load YouTube stats:", err);
    setText("source", "Could not load live stats right now.");
  }
})();