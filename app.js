
/* =========================================
   ORBITAL — APPLICATION ENGINE
========================================= */

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const audio = $("audio-player");


/* LOGIN + AUTOMATIC USER REGISTRATION */

const PASSCODE = "1";

const SUPABASE_URL = "https://ywsliucnoopdogbspxzq.supabase.co";

/* Put your Supabase publishable / anon key here*/
const SUPABASE_PUBLIC_KEY = "sb_publishable_3TuiyX9RBKvszENg2IxzAA_zxlR_9Fd";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLIC_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);

async function unlockStation() {
  $("gate").classList.add("hidden");
  $("app").classList.remove("hidden");
  $("gate-message").textContent = "Access granted.";
}

async function initializeUser() {
  try {
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    if (sessionData.session) {
      await unlockStation();
      return;
    }

    /* No existing session: show the passcode gate*/
    $("gate").classList.remove("hidden");
    $("app").classList.add("hidden");

  } catch (error) {
    console.error("ORBITAL session error:", error);
    $("gate-message").textContent = "Could not restore your session.";
  }
}

$("gate-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  if ($("passcode").value !== PASSCODE) {
    $("gate-message").textContent = "Incorrect passcode.";
    return;
  }

  $("gate-message").textContent = "Creating your station identity...";

  try {
    const { data, error } =
      await supabaseClient.auth.signInAnonymously();

    if (error) throw error;

    if (!data.user) {
      throw new Error("Anonymous account was not created.");
    }

    localStorage.removeItem("orbital-unlocked");

    await unlockStation();

    console.log("ORBITAL user ID:", data.user.id);

  } catch (error) {
    console.error("ORBITAL registration error:", error);

    $("gate-message").textContent =
      "Could not create your account. Please try again.";
  }
});

initializeUser();

  /* Lightweight player defaults — no settings bar or modal */
  const settings = {
    stars: true,
    density: 180,
    speed: 1,
    reduceMotion: false
  };
  audio.volume = 0.7;


  /* STARFIELD */

  const canvas = $("orbital-space");
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let stars = [];

  let mouseX = 0;
  let mouseY = 0;

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    canvas.style.width = width + "px";
    canvas.style.height = height + "px";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = settings.stars
      ? Math.min(
          settings.density,
          width < 700 ? 130 : 350
        )
      : 0;

    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.6 + 0.3,
      speed: Math.random() * 0.25 + 0.05,
      opacity: Math.random() * 0.7 + 0.2,
      phase: Math.random() * Math.PI * 2
    }));
  }

  window.addEventListener("resize", resizeCanvas);

  window.addEventListener("mousemove", (event) => {
    mouseX = (event.clientX / width - 0.5) * 15;
    mouseY = (event.clientY / height - 0.5) * 15;
  });

  function animate(time) {
    ctx.clearRect(0, 0, width, height);

    if (settings.stars && !settings.reduceMotion) {
      for (const star of stars) {
        star.y -= star.speed * settings.speed;

        if (star.y < 0) {
          star.y = height;
          star.x = Math.random() * width;
        }

        const twinkle =
          0.5 + Math.sin(time * 0.001 + star.phase) * 0.5;

        ctx.beginPath();

        ctx.arc(
          star.x + mouseX * star.size,
          star.y + mouseY * star.size,
          star.size,
          0,
          Math.PI * 2
        );

        ctx.fillStyle =
          `rgba(180, 215, 255, ${star.opacity * twinkle})`;

        ctx.fill();
      }
    }

    requestAnimationFrame(animate);
  }

  resizeCanvas();
  requestAnimationFrame(animate);

  /* MUSIC LIBRARY + TIMED LYRICS */

  let tracks = [];

  let currentIndex = -1;

  // ORBITAL — DRAG & DROP ORDER
  let draggedTrackIndex = null;

  const TRACK_ORDER_KEY = "orbital-custom-track-order";

  function makeOrb(track, index, active = false) {
    const button = document.createElement("button");
    button.className = `track orb-track${active ? " active" : ""}`;
    button.type = "button";
    button.setAttribute("aria-label", `Play ${track.title}`);
    button.dataset.trackIndex = String(index);


    /* DRAG & DROP */

    button.draggable = true;

    button.addEventListener("dragstart", (event) => {
      draggedTrackIndex = Number(button.dataset.trackIndex);

      button.classList.add("is-dragging");

      event.dataTransfer.effectAllowed = "move";

      event.dataTransfer.setData(
        "text/plain",
        String(draggedTrackIndex)
      );
    });

    button.addEventListener("dragover", (event) => {
      event.preventDefault();

      event.dataTransfer.dropEffect = "move";
    });

    button.addEventListener("drop", (event) => {
      event.preventDefault();

      const targetIndex = Number(button.dataset.trackIndex);

      const sourceIndex = draggedTrackIndex;

      if (sourceIndex === null || sourceIndex === targetIndex) {
        return;
      }

      moveTrack(sourceIndex, targetIndex);
    });

    button.addEventListener("dragend", () => {
      draggedTrackIndex = null;

      button.classList.remove("is-dragging");
    });


    const cover = document.createElement("span");
    cover.className = "orb-cover";
    if (track.coverUrl) {
      const img = document.createElement("img");
      img.src = track.coverUrl;
      img.alt = "";
      img.loading = "lazy";
      img.onerror = () => {
        cover.replaceChildren();
        cover.classList.add("no-cover");
        cover.textContent = track.title;
      };
      cover.appendChild(img);
    } else {
      cover.classList.add("no-cover");
      cover.textContent = track.title;
    }

    const lyricBubble = document.createElement("span");
    lyricBubble.className = "track-lyrics-bubble";
    lyricBubble.setAttribute("aria-live", "polite");
    button.append(cover, lyricBubble);
    button.addEventListener("click", () => playTrack(index));
    return button;
  }


/* =========================================
   ORBITAL — DRAG & DROP TRACK ORDER
========================================= */

function saveTrackOrder() {
  const order = tracks.map(track => String(track.id));

  localStorage.setItem(
    TRACK_ORDER_KEY,
    JSON.stringify(order)
  );
}

function applySavedTrackOrder() {
  try {
    const savedOrder = JSON.parse(
      localStorage.getItem(TRACK_ORDER_KEY) || "[]"
    );

    if (!Array.isArray(savedOrder) || !savedOrder.length) {
      return;
    }

    const orderMap = new Map(
      savedOrder.map((id, index) => [
        String(id),
        index
      ])
    );

    tracks.sort((a, b) => {
      const indexA = orderMap.has(String(a.id))
        ? orderMap.get(String(a.id))
        : Infinity;

      const indexB = orderMap.has(String(b.id))
        ? orderMap.get(String(b.id))
        : Infinity;

      return indexA - indexB;
    });

  } catch (error) {
    console.error("ORBITAL: Could not restore track order.", error);
  }
}

  function moveTrack(fromIndex, toIndex) {
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= tracks.length ||
      toIndex >= tracks.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    // Keep the currently playing track
    const playingTrackId = tracks[currentIndex]?.id;

    // Move track
    const movedTrack = tracks.splice(fromIndex, 1)[0];

    tracks.splice(toIndex, 0, movedTrack);

    // Restore current playing index
    if (playingTrackId !== undefined) {
      currentIndex = tracks.findIndex(
        track => String(track.id) === String(playingTrackId)
      );
    }

    // Save custom order
    saveTrackOrder();

    // Rebuild visual orbit positions
    renderTracks();

    // Update playback visuals
    updateOrbitPlayback();

    /* =========================================
      ORBITAL — LYRIC SPACE REPULSION
    ========================================= */

    function repelTracksFromLyrics(playingOrb, bubble) {
      const orbit = playingOrb.closest(".orbit-cluster");
      if (!orbit) return;

      const bubbleRect = bubble.getBoundingClientRect();

      const bubbleX = bubbleRect.left + bubbleRect.width / 2;
      const bubbleY = bubbleRect.top + bubbleRect.height / 2;

      orbit.querySelectorAll(".orb-track").forEach((orb) => {
        if (orb === playingOrb) return;

        const rect = orb.getBoundingClientRect();

        const orbX = rect.left + rect.width / 2;
        const orbY = rect.top + rect.height / 2;

        const dx = orbX - bubbleX;
        const dy = orbY - bubbleY;

        const distance = Math.hypot(dx, dy) || 1;

        const minDistance =
          Math.max(bubbleRect.width, bubbleRect.height) * 0.55;

        if (distance < minDistance + 50) {
          const force = Math.min(
            65,
            (minDistance + 50 - distance) * 0.7
          );

          const repelX = (dx / distance) * force;
          const repelY = (dy / distance) * force;

          orb.style.setProperty("--lyrics-x", `${repelX}px`);
          orb.style.setProperty("--lyrics-y", `${repelY}px`);
        } else {
          orb.style.setProperty("--lyrics-x", "0px");
          orb.style.setProperty("--lyrics-y", "0px");
        }
      });
    }



    syncLyrics();

    refreshOrbitConnectors();

    console.log("ORBITAL: Track order saved.");
  }


  function renderTracks() {
    const container = $("tracks");
    container.innerHTML = "";
    const linkSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    linkSvg.classList.add("orbit-links");
    linkSvg.setAttribute("aria-hidden", "true");
    container.appendChild(linkSvg);

    const tracksPerOrbit = 7;
    const loosePositions = [
      [24, 25], [76, 24], [77, 66], [56, 80], [23, 70], [49, 17]
    ];

    for (let start = 0; start < tracks.length; start += tracksPerOrbit) {
      const orbitNumber = Math.floor(start / tracksPerOrbit);
      const orbit = document.createElement("section");
      orbit.className = `orbit-cluster ${orbitNumber % 2 === 0 ? "orbit-left" : "orbit-right"}`;
      orbit.setAttribute("aria-label", `Music orbit ${orbitNumber + 1}`);

      const centerTrack = makeOrb(tracks[start], start, start === currentIndex);
      centerTrack.classList.add("orbit-center");
      orbit.appendChild(centerTrack);

      const end = Math.min(start + tracksPerOrbit, tracks.length);
      for (let index = start + 1; index < end; index++) {
        const satellite = makeOrb(tracks[index], index, index === currentIndex);
        satellite.classList.add("orbit-satellite");
        const pos = loosePositions[(index - start - 1 + orbitNumber * 2) % loosePositions.length];
        satellite.style.setProperty("--x", `${pos[0]}%`);
        satellite.style.setProperty("--y", `${pos[1]}%`);
        orbit.appendChild(satellite);
      }

      orbit.addEventListener("mouseenter", refreshOrbitConnectors);
      orbit.addEventListener("mouseleave", refreshOrbitConnectors);
      orbit.addEventListener("focusin", refreshOrbitConnectors);
      orbit.addEventListener("focusout", () => requestAnimationFrame(refreshOrbitConnectors));
      container.appendChild(orbit);

      /* ORBITAL — smooth playback repulsion*/

      if (currentIndex >= start && currentIndex < end) {
        const playing = orbit.querySelector(
          `.orb-track[data-track-index="${currentIndex}"]`
        );

        if (!playing) continue;

        const playingX = playing.classList.contains("orbit-center")
          ? 50
          : parseFloat(playing.style.getPropertyValue("--x"));

        const playingY = playing.classList.contains("orbit-center")
          ? 50
          : parseFloat(playing.style.getPropertyValue("--y"));

        orbit.querySelectorAll(".orb-track").forEach((orb) => {
          if (orb === playing) return;

          const x = orb.classList.contains("orbit-center")
            ? 50
            : parseFloat(orb.style.getPropertyValue("--x"));

          const y = orb.classList.contains("orbit-center")
            ? 50
            : parseFloat(orb.style.getPropertyValue("--y"));

          const dx = x - playingX;
          const dy = y - playingY;
          const distance = Math.hypot(dx, dy) || 1;

          const repelX = (dx / distance) * 14;
          const repelY = (dy / distance) * 14;

          orb.classList.add("is-near-playing");

          /* Start from the original position*/
          orb.style.setProperty("--repel-x", "0px");
          orb.style.setProperty("--repel-y", "0px");

          /* Animate outward on the next frame*/
          requestAnimationFrame(() => {
            orb.style.setProperty("--repel-x", `${repelX}px`);
            orb.style.setProperty("--repel-y", `${repelY}px`);
          });
        });
      }
    }
    requestAnimationFrame(refreshOrbitConnectors);
    syncLyrics();
  }

  /* ORBITAL — update playback without rebuilding tracks */

  function updateOrbitPlayback() {
    document.querySelectorAll(".orbit-cluster").forEach((orbit) => {
      const playing = orbit.querySelector(
        `.orb-track[data-track-index="${currentIndex}"]`
      );

      orbit.querySelectorAll(".orb-track").forEach((orb) => {
        const isPlaying = Number(orb.dataset.trackIndex) === currentIndex;

        orb.classList.toggle("active", isPlaying);
        orb.classList.remove("is-near-playing");

        let repelX = 0;
        let repelY = 0;

        if (playing && orb !== playing) {
          const playingX = playing.classList.contains("orbit-center")
            ? 50
            : parseFloat(playing.style.getPropertyValue("--x"));

          const playingY = playing.classList.contains("orbit-center")
            ? 50
            : parseFloat(playing.style.getPropertyValue("--y"));

          const x = orb.classList.contains("orbit-center")
            ? 50
            : parseFloat(orb.style.getPropertyValue("--x"));

          const y = orb.classList.contains("orbit-center")
            ? 50
            : parseFloat(orb.style.getPropertyValue("--y"));

          const dx = x - playingX;
          const dy = y - playingY;
          const distance = Math.hypot(dx, dy) || 1;

          repelX = (dx / distance) * 14;
          repelY = (dy / distance) * 14;

          orb.classList.add("is-near-playing");
        }

        /* مستقیم از موقعیت فعلی به موقعیت جدید برود*/
        orb.style.setProperty("--repel-x", `${repelX}px`);
        orb.style.setProperty("--repel-y", `${repelY}px`);
      });
    });
  }

  function refreshOrbitConnectors() {
    const container = $("tracks");
    const orbits = [...container.querySelectorAll(".orbit-cluster")];
    const svg = container.querySelector(".orbit-links");
    if (!svg) return;
    const bounds = container.getBoundingClientRect();
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("width", width);
    svg.setAttribute("height", height);
    svg.innerHTML = "";
    orbits.forEach((orbit, index) => {
      const activeInside = !!orbit.querySelector(`.orb-track[data-track-index="${currentIndex}"]`);
      orbit.classList.toggle("is-engaged", orbit.matches(":hover") || orbit.matches(":focus-within") || activeInside);
      if (index >= orbits.length - 1) return;
      const a = orbit.querySelector(".orbit-center").getBoundingClientRect();
      const b = orbits[index + 1].querySelector(".orbit-center").getBoundingClientRect();
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", a.left + a.width / 2 - bounds.left);
      line.setAttribute("y1", a.top + a.height / 2 - bounds.top);
      line.setAttribute("x2", b.left + b.width / 2 - bounds.left);
      line.setAttribute("y2", b.top + b.height / 2 - bounds.top);
      line.classList.add("orbit-link-line");
      const activeOrbitIndex = currentIndex >= 0 ? Math.floor(currentIndex / 7) : -1;
      if (index < activeOrbitIndex) line.classList.add("is-lit");
      svg.appendChild(line);
    });
  }

  /* Recalculate SVG connector coordinates after responsive reflow / device rotation.*/
  let connectorResizeFrame = 0;
  const scheduleConnectorRefresh = () => {
    cancelAnimationFrame(connectorResizeFrame);
    connectorResizeFrame = requestAnimationFrame(refreshOrbitConnectors);
  };
  window.addEventListener("resize", scheduleConnectorRefresh, { passive: true });
  window.addEventListener("orientationchange", scheduleConnectorRefresh, { passive: true });
  if ("ResizeObserver" in window) {
    const tracksContainer = $("tracks");
    new ResizeObserver(scheduleConnectorRefresh).observe(tracksContainer);
  }

      /* =========================================
      ORBITAL — LYRIC SPACE REPULSION
    ========================================= */
    function clearLyricsRepulsion() {
      document.querySelectorAll(".orb-track").forEach((orb) => {
        orb.style.setProperty("--lyrics-x", "0px");
        orb.style.setProperty("--lyrics-y", "0px");
      });
    }

    function repelTracksFromLyrics(playingOrb, bubble) {
      const orbit = playingOrb.closest(".orbit-cluster");
      if (!orbit) return;

      const orbitRect = orbit.getBoundingClientRect();
      const bubbleRect = bubble.getBoundingClientRect();

      if (!bubbleRect.width || !bubbleRect.height) return;

      const bubbleX = bubbleRect.left + bubbleRect.width / 2;
      const bubbleY = bubbleRect.top + bubbleRect.height / 2;

      const minDistance = Math.max(
        bubbleRect.width,
        bubbleRect.height
      ) * 0.6;

      orbit.querySelectorAll(".orb-track").forEach((orb) => {
        if (orb === playingOrb) return;

        const x = orb.classList.contains("orbit-center")
          ? 50
          : parseFloat(orb.style.getPropertyValue("--x"));

        const y = orb.classList.contains("orbit-center")
          ? 50
          : parseFloat(orb.style.getPropertyValue("--y"));

        const orbX = orbitRect.left + orbitRect.width * x / 100;
        const orbY = orbitRect.top + orbitRect.height * y / 100;

        const dx = orbX - bubbleX;
        const dy = orbY - bubbleY;

        const distance = Math.hypot(dx, dy) || 1;

        let repelX = 0;
        let repelY = 0;

        if (distance < minDistance + 60) {
          const force = Math.min(
            100,
            (minDistance + 60 - distance) * 0.85
          );

          repelX = (dx / distance) * force;
          repelY = (dy / distance) * force;
        }

        orb.style.setProperty("--lyrics-x", `${repelX}px`);
        orb.style.setProperty("--lyrics-y", `${repelY}px`);
      });
    } 

  function renderLyrics() {
    syncLyrics();
  }

  function syncLyrics() {
    document.querySelectorAll(".track-lyrics-bubble").forEach((bubble) => {
      bubble.replaceChildren();
      bubble.classList.remove("is-visible");
    });

    const track = tracks[currentIndex];
    if (!track || !track.lyrics || !track.lyrics.length || audio.paused) {
      clearLyricsRepulsion();
      refreshOrbitConnectors();
      return;
    }

    const orb = document.querySelector(`.orb-track[data-track-index="${currentIndex}"]`);
    const bubble = orb?.querySelector(".track-lyrics-bubble");
    if (!bubble) return;

    let active = track.lyrics.findIndex((line, i) => {
      const next = track.lyrics[i + 1];
      return audio.currentTime >= line[0] && (!next || audio.currentTime < next[0]);
    });
    if (active < 0) active = 0;

    [active, active + 1].forEach((lineIndex, offset) => {
      if (lineIndex >= track.lyrics.length) return;
      const line = document.createElement("span");
      line.className = offset === 0 ? "lyric-current" : "lyric-next";
      line.textContent = track.lyrics[lineIndex][1];
      bubble.appendChild(line);
    });
    bubble.classList.add("is-visible");

    requestAnimationFrame(() => {
      if (bubble.classList.contains("is-visible")) {
        repelTracksFromLyrics(orb, bubble);
      }
    });

    refreshOrbitConnectors();
  }

  function playTrack(index) {
    if (index < 0 || index >= tracks.length) return;
    currentIndex = index;
    const track = tracks[index];
    $("top-player").classList.add("is-visible");
    $("current-title").textContent = track.title;
    $("current-subtitle").textContent = track.artist;
    $("current-cover").className = "cover image-cover";
    $("current-cover").innerHTML = `<img src="${track.coverUrl}" alt="${track.title} cover">`;
    updateOrbitPlayback();
    syncLyrics();
    refreshOrbitConnectors();
    audio.preload = "none";
    audio.src = track.src;
    audio.load();

    // ORBITAL — Custom Start Time
    const START_TIMES = {
      "103": 96
    };

    const startTime = START_TIMES[String(track.id)];

    if (startTime !== undefined) {
      audio.addEventListener("loadedmetadata", function seekToStart() {
        audio.removeEventListener("loadedmetadata", seekToStart);

        audio.currentTime = startTime;
      }, { once: true });
    }

    audio.play().catch(() => {
      $("current-subtitle").textContent =
        `${track.artist} · Tap play to start`;
    });
  }

  $("play-btn").addEventListener("click", () => {
    if (currentIndex < 0) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  });
  $("next-btn").addEventListener("click", () => playTrack((currentIndex + 1) % tracks.length));
  $("prev-btn").addEventListener("click", () => playTrack((currentIndex - 1 + tracks.length) % tracks.length));

  audio.addEventListener("play", () => { $("play-btn").textContent = "Ⅱ"; syncLyrics(); });
  audio.addEventListener("pause", () => { $("play-btn").textContent = "▶"; syncLyrics(); });
  audio.addEventListener("ended", () => {
    if (tracks.length > 1) playTrack((currentIndex + 1) % tracks.length);
    else { audio.currentTime = 0; $("progress").value = 0; $("elapsed").textContent = "00:00"; }
  });
  audio.addEventListener("timeupdate", () => {
    if (!audio.duration) return;
    $("progress").value = (audio.currentTime / audio.duration) * 100;
    $("elapsed").textContent = formatTime(audio.currentTime);
    $("duration").textContent = formatTime(audio.duration);
    syncLyrics();
  });
  audio.addEventListener("loadedmetadata", () => {
    $("duration").textContent = formatTime(audio.duration);
  });
  $("progress").addEventListener("input", () => {
    if (audio.duration) audio.currentTime = (Number($("progress").value) / 100) * audio.duration;
  });
  function formatTime(seconds) {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }

  /* IMPORT AUDIO — local preview only; files are not uploaded to GitHub */
  $("upload-btn").addEventListener("click", () => $("music-upload").click());
  $("music-upload").addEventListener("change", (event) => {
    const files = Array.from(event.target.files);
    if (!files.length) return;
    const file = files[0];
    const url = URL.createObjectURL(file);
    tracks.push({
      id: `local-${Date.now()}`,
      title: file.name.replace(/\.[^/.]+$/, ""),
      artist: "Local preview",
      subtitle: "Local preview",
      src: url,
      coverUrl: "media/goor-hoomaan.jpg",
      lyrics: []
    });
    playTrack(tracks.length - 1);
    event.target.value = "";
  });

  /* SUPABASE MUSIC LIBRARY */
  /* Paste your Supabase Project URL and publishable/anon key here.
  Never use a secret or service_role key in this public website.*/

  function storagePublicUrl(bucket, path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${encodedPath}`;
  }

  function parseLyrics(value) {
    if (!value) return [];
    if (Array.isArray(value)) {
      return value.filter(line => Array.isArray(line) && line.length >= 2)
        .map(line => [Number(line[0]) || 0, String(line[1])])
        .sort((a, b) => a[0] - b[0]);
    }
    const text = String(value).trim();
    if (!text) return [];
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) return parseLyrics(parsed);
    } catch (_) { /* Continue with LRC/plain text. */ }

    const timedLines = [];
    const lrcPattern = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      const matches = [...line.matchAll(lrcPattern)];
      if (!matches.length) continue;
      const lyricText = line.replace(lrcPattern, "").trim();
      if (!lyricText) continue;
      for (const match of matches) {
        const fraction = match[3] ? Number(`0.${match[3]}`) : 0;
        timedLines.push([Number(match[1]) * 60 + Number(match[2]) + fraction, lyricText]);
      }
    }
    if (timedLines.length) return timedLines.sort((a, b) => a[0] - b[0]);
    return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
      .map((line, index) => [index * 4, line]);
  }

  function mapSupabaseTrack(row) {
    return {
      id: row.id,
      title: row.title || "Untitled signal",
      artist: row.artist || "Unknown artist",
      subtitle: row.artist || "",
      src: storagePublicUrl("audio", row.audio_path),
      coverUrl: storagePublicUrl("covers", row.cover_path),
      lyrics: parseLyrics(row.lyrics)
    };
  }

  async function loadLibrary() {
    const container = $("tracks");
    container.innerHTML = '<p class="lyrics-placeholder">Loading music library…</p>';

    if (SUPABASE_PUBLIC_KEY.includes("PASTE_YOUR_")) {
      container.innerHTML = '<p class="lyrics-placeholder">Add your Supabase public key in app.js to load the music library.</p>';
      console.warn("ORBITAL: Supabase public key has not been configured.");
      return;
    }

    try {
      const endpoint = `${SUPABASE_URL}/rest/v1/tracks?select=id,title,artist,lyrics,audio_path,cover_path,duration,track_order,is_published&is_published=eq.true&order=track_order.asc,created_at.asc`;
      const response = await fetch(endpoint, {
        method: "GET",
        headers: {
          "apikey": SUPABASE_PUBLIC_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLIC_KEY}`
        },
        cache: "no-store"
      });

      if (!response.ok) {
        const details = await response.text();
        throw new Error(`Supabase request failed (${response.status}): ${details}`);
      }

      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error("Unexpected Supabase response.");

            
      tracks = rows
        .filter(row => row && row.title && row.artist && row.audio_path)
        .map(mapSupabaseTrack);

      // Restore custom arrangement
      applySavedTrackOrder();

      // Render orbital tracks
      renderTracks();


      if (!tracks.length) {
        container.innerHTML = '<p class="lyrics-placeholder">No published tracks yet.</p>';
      }
    } catch (error) {
      container.innerHTML = '<p class="lyrics-placeholder">Could not load the online music library. Check the Supabase URL, public key, table policy, and network access.</p>';
      console.error("ORBITAL Supabase library error:", error);
    }
  }

  loadLibrary();


  /* =================================
   ORBITAL HEART PROGRESS
================================= */

const heart = $("orbital-heart");

if (heart && audio) {
  const STORAGE_KEY = "orbital-heart-time";
  const TARGET_TIME = 200 * 60 * 60 * 1000;

  let totalTime = Number(localStorage.getItem(STORAGE_KEY)) || 0;
  let lastStart = null;
  let timer = null;

  function updateHeart() {
    const progress = Math.min(totalTime / TARGET_TIME, 1);
    const percent = progress * 100;
    heart.classList.toggle(
      "heart-complete",
      progress >= 1
    );
    heart.style.setProperty(
      "--heart-progress",
      percent + "%"
    );

    heart.title =
      `ORBITAL ❤️ ${percent.toFixed(2)}%`;
  }

  function saveTime() {
    if (lastStart !== null) {
      totalTime += Date.now() - lastStart;
      lastStart = Date.now();

      totalTime = Math.min(totalTime, TARGET_TIME);

      localStorage.setItem(
        STORAGE_KEY,
        totalTime.toString()
      );

      updateHeart();
    }
  }

  function startCounting() {
    if (lastStart !== null) return;
    heart.classList.add("music-playing");
    lastStart = Date.now();

    timer = setInterval(saveTime, 1000);
  }

  function stopCounting() {
    heart.classList.remove("music-playing");
    if (lastStart !== null) {
      totalTime += Date.now() - lastStart;
      lastStart = null;
    }

    clearInterval(timer);
    timer = null;

    totalTime = Math.min(totalTime, TARGET_TIME);

    localStorage.setItem(
      STORAGE_KEY,
      totalTime.toString()
    );

    updateHeart();
  }

  audio.addEventListener("playing", startCounting);
  audio.addEventListener("pause", stopCounting);
  audio.addEventListener("ended", stopCounting);

  window.addEventListener("pagehide", stopCounting);

  updateHeart();
}

})();
