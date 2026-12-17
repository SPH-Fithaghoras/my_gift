
/* =========================================
   ORBITAL — APPLICATION ENGINE
========================================= */

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const audio = $("audio-player");

  /* LOGIN */

  const PASSCODE = "1";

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

  const tracks = [
    {
      id: "goor-hoomaan",
      title: "Goor",
      artist: "Hoomaan",
      subtitle: "Hoomaan · Single",
      src: "media/goor-hoomaan.mp3",
      coverUrl: "media/goor-hoomaan.jpg",
      lyrics: [
        [8, "دنیام یه قبرستونه که دفن شده توش امیدام"],
        [14, "چشمای جغد شب کور شد از وقتی که دور شدیم ما"],
        [20, "این خونه رو بی تو من سرد و بی روح نمی خوام"],
        [26, "بیا آخرین بوسه ی آخرین روز دیدار"],
        [34, "بیا که تنها رفیق من همین تنهاییه"],
        [40, "بیا که معلوم نی نفس می کشم فردا دیگه"],
        [46, "بیا که شهرمون شهر جنگ و رگباره"],
        [52, "بیا که عمری نمونده واسه این سیاره"],
        [60, "چه راحت آرزوهامونو سپردیم به باد"],
        [66, "چه راحت پر شد از ناامیدی امید ما"],
        [72, "چیشد که ما تو راه رویامون اسیر شدیم"],
        [78, "چقدر زود شکستیم چه زود پیر شدیم"],
        [86, "دنیام یه قبرستونه که دفن شده توش امیدام"],
        [92, "چشمای جغد شب کور شد از وقتی که دور شدیم ما"],
        [98, "این خونه رو بی تو من سرد و بی روح نمی خوام"],
        [104, "بیا آخرین بوسه ی آخرین روز دیدار"]
      ]
    }
  ];

  let currentIndex = -1;

  function makeOrb(track, index, active = false) {
    const button = document.createElement("button");
    button.className = `track orb-track${active ? " active" : ""}`;
    button.type = "button";
    button.setAttribute("aria-label", `Play ${track.title} by ${track.artist}`);

    const cover = document.createElement("span");
    cover.className = "orb-cover";
    const img = document.createElement("img");
    img.src = track.coverUrl;
    img.alt = `${track.title} cover`;
    cover.appendChild(img);

    const info = document.createElement("span");
    info.className = "track-info";
    const title = document.createElement("b");
    title.textContent = track.title;
    const artist = document.createElement("small");
    artist.textContent = track.artist;
    info.append(title, artist);
    button.append(cover, info);
    button.addEventListener("click", () => playTrack(index));
    return button;
  }

  function renderTracks() {
    const container = $("tracks");
    container.innerHTML = "";
    tracks.forEach((track, index) => {
      container.appendChild(makeOrb(track, index, index === currentIndex));
    });
  }

  function renderLyrics() {
    syncLyrics();
  }

  function syncLyrics() {
    const track = tracks[currentIndex];
    if (!track) return;
    let active = -1;
    for (let i = 0; i < track.lyrics.length; i++) {
      if (audio.currentTime >= track.lyrics[i][0]) active = i;
      else break;
    }
    const container = $("lyrics-lines");
    container.innerHTML = "";
    if (active < 0) {
      const waiting = document.createElement("p");
      waiting.className = "lyrics-placeholder";
      waiting.textContent = "Lyrics will appear with the music…";
      container.appendChild(waiting);
      return;
    }
    [active - 1, active, active + 1].forEach((i) => {
      if (i < 0 || i >= track.lyrics.length) return;
      const p = document.createElement("p");
      p.className = `lyric-line${i === active ? " current" : ""}`;
      p.textContent = track.lyrics[i][1];
      container.appendChild(p);
    });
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
    $("lyrics-title").textContent = `${track.title} — ${track.artist}`;
    audio.preload = "none";
    audio.src = track.src;
    audio.load();
    audio.play().catch(() => {
      $("current-subtitle").textContent = `${track.artist} · Tap play to start`;
    });
    recent = [
      { id: track.id, title: track.title, artist: track.artist },
      ...recent.filter((item) => item.id !== track.id)
    ].slice(0, 10);
    renderTracks();
    renderLyrics();
  }

  $("play-btn").addEventListener("click", () => {
    if (currentIndex < 0) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  });
  $("next-btn").addEventListener("click", () => playTrack((currentIndex + 1) % tracks.length));
  $("prev-btn").addEventListener("click", () => playTrack((currentIndex - 1 + tracks.length) % tracks.length));

  audio.addEventListener("play", () => { $("play-btn").textContent = "Ⅱ"; });
  audio.addEventListener("pause", () => { $("play-btn").textContent = "▶"; });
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

  renderTracks();

})();
