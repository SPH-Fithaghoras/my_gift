
/* =========================================
   ORBITAL — APPLICATION ENGINE
========================================= */

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const audio = $("audio-player");

  /* LOGIN */

  const PASSCODE = "orbit-2026";

  $("gate-form").addEventListener("submit", (event) => {
    event.preventDefault();

    if ($("passcode").value === PASSCODE) {
      $("gate").classList.add("hidden");
      $("app").classList.remove("hidden");

      $("gate-message").textContent = "Access granted.";

      localStorage.setItem("orbital-unlocked", "true");
    } else {
      $("gate-message").textContent = "Incorrect passcode.";
    }
  });

  $("lock-btn").addEventListener("click", () => {
    $("app").classList.add("hidden");
    $("gate").classList.remove("hidden");
    $("passcode").value = "";
  });

  /* SETTINGS */

  const defaultSettings = {
    theme: "blue",
    background: "space",
    stars: true,
    glow: true,
    density: 180,
    speed: 1,
    ambient: false,
    remember: false,
    reduceMotion: false,
    volume: 0.7
  };

  let settings = { ...defaultSettings };

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem("orbital-settings"));
      if (saved) settings = { ...defaultSettings, ...saved };
    } catch {
      settings = { ...defaultSettings };
    }

    applySettings();
  }

  function applySettings() {
    document.body.dataset.theme = settings.theme;
    document.body.dataset.background = settings.background;

    $("stars-toggle").checked = settings.stars;
    $("glow-toggle").checked = settings.glow;
    $("star-density").value = settings.density;
    $("animation-speed").value = settings.speed;
    $("ambient-toggle").checked = settings.ambient;
    $("remember-toggle").checked = settings.remember;
    $("motion-toggle").checked = settings.reduceMotion;
    $("theme-select").value = settings.theme;
    $("background-select").value = settings.background;
    $("volume").value = settings.volume;

    document.body.classList.toggle(
      "reduce-motion",
      settings.reduceMotion
    );

    document.querySelectorAll(".nebula").forEach((el) => {
      el.style.display = settings.glow ? "" : "none";
    });

    audio.volume = settings.volume;

    resizeCanvas();
  }

  function readSettings() {
    settings.theme = $("theme-select").value;
    settings.background = $("background-select").value;
    settings.stars = $("stars-toggle").checked;
    settings.glow = $("glow-toggle").checked;
    settings.density = Number($("star-density").value);
    settings.speed = Number($("animation-speed").value);
    settings.ambient = $("ambient-toggle").checked;
    settings.remember = $("remember-toggle").checked;
    settings.reduceMotion = $("motion-toggle").checked;
    settings.volume = Number($("volume").value);
  }

  $("settings-btn").addEventListener("click", () => {
    $("settings-modal").classList.remove("hidden");
  });

  $("close-settings").addEventListener("click", () => {
    $("settings-modal").classList.add("hidden");
  });

  $("save-settings").addEventListener("click", () => {
    readSettings();
    applySettings();

    localStorage.setItem(
      "orbital-settings",
      JSON.stringify(settings)
    );

    $("settings-modal").classList.add("hidden");
  });

  $("reset-settings").addEventListener("click", () => {
    settings = { ...defaultSettings };
    applySettings();

    localStorage.setItem(
      "orbital-settings",
      JSON.stringify(settings)
    );
  });

  $("volume").addEventListener("input", () => {
    audio.volume = Number($("volume").value);
    settings.volume = audio.volume;
  });

  loadSettings();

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

  /* MUSIC LIBRARY */

  let tracks = [
    {
      title: "Starlight drift",
      subtitle: "Ambient / Deep space",
      cover: "cover-a",
      icon: "✦",
      src: ""
    },
    {
      title: "After the blue",
      subtitle: "Electronic / Night",
      cover: "cover-b",
      icon: "☾",
      src: ""
    },
    {
      title: "Orbiting silence",
      subtitle: "Chill / Instrumental",
      cover: "cover-c",
      icon: "✧",
      src: ""
    },
    {
      title: "Solar echoes",
      subtitle: "Dreamwave / Cosmic",
      cover: "cover-d",
      icon: "⌁",
      src: ""
    }
  ];

  let currentIndex = -1;
  let favorites = JSON.parse(
    localStorage.getItem("orbital-favorites") || "[]"
  );

  let recent = JSON.parse(
    localStorage.getItem("orbital-recent") || "[]"
  );

  function saveLibrary() {
    localStorage.setItem(
      "orbital-favorites",
      JSON.stringify(favorites)
    );

    localStorage.setItem(
      "orbital-recent",
      JSON.stringify(recent)
    );
  }

  function renderTracks() {
    $("tracks").innerHTML = "";

    tracks.forEach((track, index) => {
      const button = document.createElement("button");

      button.className = "track";
      button.innerHTML = `
        <span class="cover ${track.cover}">${track.icon}</span>
        <span class="track-info">
          <b></b>
          <small></small>
        </span>
        <span class="play-symbol">▶</span>
      `;

      button.querySelector("b").textContent = track.title;
      button.querySelector("small").textContent = track.subtitle;

      button.addEventListener("click", () => playTrack(index));

      $("tracks").appendChild(button);
    });

    renderList("favorite-list", favorites);
    renderList("recent-list", recent);
  }

  function renderList(containerId, list) {
    const container = $(containerId);
    container.innerHTML = "";

    if (!list.length) {
      container.innerHTML =
        '<p class="muted">No signals here yet.</p>';
      return;
    }

    list.forEach((track) => {
      const button = document.createElement("button");
      button.className = "track";

      const cover = document.createElement("span");
      cover.className = `cover ${track.cover}`;
      cover.textContent = track.icon;

      const info = document.createElement("span");
      info.className = "track-info";

      const title = document.createElement("b");
      title.textContent = track.title;

      const subtitle = document.createElement("small");
      subtitle.textContent = track.subtitle;

      info.append(title, subtitle);
      button.append(cover, info);

      button.addEventListener("click", () => {
        const index = tracks.findIndex(
          (item) => item.title === track.title
        );

        if (index >= 0) playTrack(index);
      });

      container.appendChild(button);
    });
  }

  function playTrack(index) {
    if (index < 0 || index >= tracks.length) return;

    currentIndex = index;

    const track = tracks[index];

    $("current-title").textContent = track.title;
    $("current-subtitle").textContent = track.subtitle;

    $("current-cover").className = `cover ${track.cover}`;
    $("current-cover").textContent = track.icon;

    if (track.src) {
      audio.src = track.src;
      audio.play().catch(() => {
        $("current-subtitle").textContent =
          "Press play to start transmission";
      });
    } else {
      audio.pause();
      $("current-subtitle").textContent =
        "Import an audio file to play this signal";
    }

    recent = [
      track,
      ...recent.filter((item) => item.title !== track.title)
    ].slice(0, 10);

    saveLibrary();
    renderTracks();
  }

  $("play-btn").addEventListener("click", () => {
    if (currentIndex === -1) {
      playTrack(0);
      return;
    }

    if (!tracks[currentIndex].src) {
      $("music-upload").click();
      return;
    }

    if (audio.paused) {
      audio.play();
      $("play-btn").textContent = "Ⅱ";
    } else {
      audio.pause();
      $("play-btn").textContent = "▶";
    }
  });

  $("next-btn").addEventListener("click", () => {
    playTrack((currentIndex + 1) % tracks.length);
  });

  $("prev-btn").addEventListener("click", () => {
    playTrack(
      (currentIndex - 1 + tracks.length) % tracks.length
    );
  });

  audio.addEventListener("play", () => {
    $("play-btn").textContent = "Ⅱ";
  });

  audio.addEventListener("pause", () => {
    $("play-btn").textContent = "▶";
  });

  audio.addEventListener("timeupdate", () => {
    if (!audio.duration) return;

    $("progress").value =
      (audio.currentTime / audio.duration) * 100;

    $("elapsed").textContent = formatTime(audio.currentTime);
    $("duration").textContent = formatTime(audio.duration);
  });

  $("progress").addEventListener("input", () => {
    if (!audio.duration) return;

    audio.currentTime =
      (Number($("progress").value) / 100) * audio.duration;
  });

  function formatTime(seconds) {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);

    return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }

  $("favorite-btn").addEventListener("click", () => {
    if (currentIndex === -1) return;

    const track = tracks[currentIndex];

    if (favorites.some((item) => item.title === track.title)) {
      favorites = favorites.filter(
        (item) => item.title !== track.title
      );
    } else {
      favorites.push(track);
    }

    saveLibrary();
    renderTracks();
  });

  /* IMPORT AUDIO */

  $("upload-btn").addEventListener("click", () => {
    $("music-upload").click();
  });

  $("music-upload").addEventListener("change", (event) => {
    const files = Array.from(event.target.files);

    files.forEach((file) => {
      const url = URL.createObjectURL(file);

      tracks.push({
        title: file.name.replace(/\.[^/.]+$/, ""),
        subtitle: "Local transmission",
        cover: "cover-c",
        icon: "♫",
        src: url
      });
    });

    renderTracks();

    if (files.length) {
      playTrack(tracks.length - files.length);
    }
  });

  /* AMBIENT SOUND */

  let ambientAudio = null;

  $("ambient-toggle").addEventListener("change", (event) => {
    if (event.target.checked) {
      ambientAudio = new Audio();
      ambientAudio.loop = true;

      // Add your own ambient audio file URL here.
      // ambientAudio.src = "media/ambient.mp3";

      if (ambientAudio.src) {
        ambientAudio.volume = audio.volume * 0.2;
        ambientAudio.play().catch(() => {});
      }
    } else if (ambientAudio) {
      ambientAudio.pause();
      ambientAudio = null;
    }
  });

  renderTracks();

})();
