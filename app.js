// ORBITAL starter interface. Replace the demo password before connecting secure backend auth.
const DEMO_PASSWORD = "orbit-2026";
const gate = document.querySelector("#gate");
const app = document.querySelector("#app");
const gateForm = document.querySelector("#gate-form");
const gateMessage = document.querySelector("#gate-message");
const passcode = document.querySelector("#passcode");
const lockBtn = document.querySelector("#lock-btn");

gateForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (passcode.value === DEMO_PASSWORD) {
    gate.classList.add("hidden");
    app.classList.remove("hidden");
    sessionStorage.setItem("orbital-unlocked", "yes");
    gateMessage.textContent = "Access required to continue.";
    passcode.value = "";
  } else {
    gateMessage.textContent = "Incorrect passcode. Try again.";
  }
});
function lockStation() {
  sessionStorage.removeItem("orbital-unlocked");
  app.classList.add("hidden");
  gate.classList.remove("hidden");
}
lockBtn.addEventListener("click", lockStation);
if (sessionStorage.getItem("orbital-unlocked") === "yes") {
  gate.classList.add("hidden");
  app.classList.remove("hidden");
}

const tracks = [
  { title: "Starlight drift", subtitle: "Ambient / Deep space", cover: "cover-a" },
  { title: "After the blue", subtitle: "Electronic / Night", cover: "cover-b" },
  { title: "Orbiting silence", subtitle: "Chill / Instrumental", cover: "cover-c" },
  { title: "Solar echoes", subtitle: "Dreamwave / Cosmic", cover: "cover-d" }
];
let current = 0;
let playing = false;
const title = document.querySelector("#current-title");
const subtitle = document.querySelector("#current-subtitle");
const cover = document.querySelector("#current-cover");
const playButton = document.querySelector("#play");
const favoriteButton = document.querySelector("#favorite");

function chooseTrack(index) {
  current = (index + tracks.length) % tracks.length;
  const track = tracks[current];
  title.textContent = track.title;
  subtitle.textContent = track.subtitle;
  cover.className = `cover ${track.cover}`;
  playing = true;
  playButton.textContent = "Ⅱ";
  document.querySelectorAll(".track").forEach((el, i) => el.classList.toggle("selected", i === current));
  localStorage.setItem("orbital-last-track", String(current));
  const history = JSON.parse(localStorage.getItem("orbital-history") || "[]");
  history.unshift({ title: track.title, playedAt: new Date().toISOString() });
  localStorage.setItem("orbital-history", JSON.stringify(history.slice(0, 30)));
}
document.querySelectorAll(".track").forEach(button => button.addEventListener("click", () => chooseTrack(Number(button.dataset.track))));
playButton.addEventListener("click", () => {
  playing = !playing;
  playButton.textContent = playing ? "Ⅱ" : "▶";
});
document.querySelector("#prev").addEventListener("click", () => chooseTrack(current - 1));
document.querySelector("#next").addEventListener("click", () => chooseTrack(current + 1));
favoriteButton.addEventListener("click", () => {
  const favorites = JSON.parse(localStorage.getItem("orbital-favorites") || "[]");
  const name = tracks[current].title;
  const exists = favorites.includes(name);
  const updated = exists ? favorites.filter(x => x !== name) : [...favorites, name];
  localStorage.setItem("orbital-favorites", JSON.stringify(updated));
  favoriteButton.textContent = exists ? "♡" : "♥";
});
const savedTrack = Number(localStorage.getItem("orbital-last-track") || 0);
chooseTrack(savedTrack);
playing = false;
playButton.textContent = "▶";

// Demo controls are visual until real audio files and player logic are connected.
