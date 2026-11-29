(function () {
  const cfg = window.ONLYGOOPS_CONFIG || {};
  const channel = cfg.twitch || "goopyb";
  const clipsEndpoint = cfg.clipsEndpoint || "https://onlygoops-clips.goopybguestbook.workers.dev";
  const isHttp = location.protocol === "http:" || location.protocol === "https:";
  const parent = isHttp ? location.hostname : "onlygoops.com";

  const playerEl = document.getElementById("player");
  if (playerEl) {
    playerEl.classList.remove("ph");
    playerEl.innerHTML = `
      <iframe
        id="twitch-frame"
        src="https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${encodeURIComponent(parent)}"
        allowfullscreen
        style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px"
      ></iframe>`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderClips(list, clipsEl) {
    const sortedTop5 = [...list]
      .sort((a, b) => new Date(b.createdAt || b.created_at || 0) - new Date(a.createdAt || a.created_at || 0))
      .slice(0, 5);

    if (!sortedTop5.length) {
      clipsEl.innerHTML = `<p class="empty">No clips yet.</p>`;
      return;
    }

    clipsEl.innerHTML = sortedTop5
      .map((clip) => {
        const title = escapeHtml(clip.title || "Twitch Clip");
        const creator = escapeHtml(clip.creatorName || clip.creator_name || channel);
        const clipId = clip.id || clip.slug || "";
        const clipUrl = clip.url || `https://www.twitch.tv/${encodeURIComponent(channel)}/clips`;
        const thumb = clip.thumbnailUrl || clip.thumbnail_url || clip.thumb || "";
        const dateRaw = clip.createdAt || clip.created_at;
        const dateLabel = dateRaw
          ? new Date(dateRaw).toLocaleDateString("en-US", { month: "short", day: "numeric" })
          : "";
        const views = typeof clip.viewCount === "number" ? `${clip.viewCount} views` : "";
        const meta = [creator, dateLabel, views].filter(Boolean).join(" • ");

        return `
          <article class="card clip" data-clip-id="${escapeHtml(clipId)}" data-clip-url="${escapeHtml(clipUrl)}" style="cursor:pointer">
            <div class="ph">
              ${thumb ? `<img src="${escapeHtml(thumb)}" alt="${title}" loading="lazy">` : `<p>Clip</p>`}
            </div>
            <div class="clip-body">
              <h3>${title}</h3>
              <p class="muted small">${escapeHtml(meta)}</p>
            </div>
          </article>`;
      })
      .join("");

    clipsEl.querySelectorAll(".clip").forEach((card) => {
      card.addEventListener("click", () => {
        const clipId = card.dataset.clipId;
        const clipUrl = card.dataset.clipUrl;
        const frame = document.getElementById("twitch-frame");
        if (clipId && frame) {
          frame.src = `https://clips.twitch.tv/embed?clip=${encodeURIComponent(clipId)}&parent=${encodeURIComponent(parent)}`;
          frame.scrollIntoView({ behavior: "smooth", block: "nearest" });
        } else if (clipUrl) {
          window.open(clipUrl, "_blank", "noopener");
        }
      });
    });
  }

  async function initClips() {
    const clipsEl = document.getElementById("clips");
    if (!clipsEl) return;

    if (Array.isArray(window.ONLYGOOPS_CLIPS) && window.ONLYGOOPS_CLIPS.length > 0) {
      renderClips(window.ONLYGOOPS_CLIPS, clipsEl);
      return;
    }

    if (!clipsEndpoint || clipsEndpoint.includes("SENIN-SUBDOMAIN")) return;

    try {
      const res = await fetch(clipsEndpoint, { cache: "no-store" });
      if (!res.ok) throw new Error("Clips fetch failed");
      const data = await res.json();
      renderClips(Array.isArray(data.clips) ? data.clips : [], clipsEl);
    } catch {
      clipsEl.innerHTML = `<p class="empty">Couldn't load clips right now.</p>`;
    }
  }

  initClips();
})();