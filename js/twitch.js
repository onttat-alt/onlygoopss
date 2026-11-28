(function () {
  const cfg = window.ONLYGOOPS_CONFIG || {};
  const channel = cfg.twitch || "goopyb";
  const isHttp = location.protocol === "http:" || location.protocol === "https:";
  const parent = isHttp ? location.hostname : "onttat-alt.github.io";

  const playerEl = document.getElementById("player");
  if (playerEl) {
    playerEl.classList.remove("ph");
    playerEl.innerHTML = `
      <iframe
        src="https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${encodeURIComponent(parent)}"
        allowfullscreen
        style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px"
      ></iframe>`;
  }

  const clipsEl = document.getElementById("clips");
  const clips = Array.isArray(window.ONLYGOOPS_CLIPS) ? window.ONLYGOOPS_CLIPS : [];
  if (clipsEl && clips.length > 0) {
    clipsEl.innerHTML = clips
      .map((clip) => {
        const title = String(clip.title || "Twitch Clip").replace(/"/g, "&quot;");
        const clipUrl = clip.url || `https://www.twitch.tv/${encodeURIComponent(channel)}/clips`;
        const embedSrc = clip.slug
          ? `https://clips.twitch.tv/embed?clip=${encodeURIComponent(clip.slug)}&parent=${encodeURIComponent(parent)}`
          : "";

        if (embedSrc) {
          return `
            <div class="card">
              <iframe
                src="${embedSrc}"
                title="${title}"
                allowfullscreen
                style="width:100%;aspect-ratio:16/9;border:0;border-radius:10px"
              ></iframe>
              <p style="margin-top:8px;font-weight:700">${title}</p>
            </div>`;
        }

        return `
          <a class="card" href="${clipUrl}" target="_blank" rel="noopener">
            ${clip.thumb ? `<img src="${clip.thumb}" alt="" loading="lazy" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px">` : ""}
            <p style="margin-top:8px;font-weight:700">${title}</p>
          </a>`;
      })
      .join("");
  }
})();