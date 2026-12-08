import { nextLocalMidnight, unlockedDays, validateSongs } from "./calendar.mjs";

const calendar = document.querySelector("#calendar");
const section = document.querySelector("#calendar-section");
const status = document.querySelector("#calendar-status");
const hint = document.querySelector("#calendar-hint");
const heading = document.querySelector("#calendar-heading");
const dialog = document.querySelector("#song-dialog");
const title = document.querySelector("#song-title");
const artist = document.querySelector("#song-artist");
const facts = document.querySelector("#song-facts");
const notes = document.querySelector("#song-notes");
const draftMessage = document.querySelector("#draft-message");
const preview = document.querySelector("#video-preview");
const youtubeLink = document.querySelector("#youtube-link");
const thumbnailError = document.querySelector("#thumbnail-error");
const categoryLabels = { classic: "Classic", christmas: "Christmas", modern: "Modern" };

let buttons = [];
let midnightTimer;
let openDay = null;
let originCard = null;

function refreshDate() {
  clearTimeout(midnightTimer);
  const now = new Date();
  const count = unlockedDays(now);
  const today = now.getFullYear() === 2026 && now.getMonth() === 11 ? now.getDate() : 0;

  for (const button of buttons) {
    const day = Number(button.dataset.day);
    const locked = day > count;
    const isToday = day === today;
    button.disabled = locked;
    button.classList.toggle("is-today", isToday);
    if (isToday) button.setAttribute("aria-current", "date");
    else button.removeAttribute("aria-current");
    button.querySelector(".day-state").textContent = locked ? "Locked" : isToday ? "Today" : "Open";
    button.setAttribute("aria-label", locked
      ? `December ${day}, locked until December ${day}, 2026`
      : `December ${day}${isToday ? ", today" : ""}, open song`);
  }

  status.textContent = `${count} of 24 doors ready to open`;
  hint.textContent = count === 0
    ? "The first door opens December 1, 2026, using your device's local time."
    : count === 24
      ? "All 24 doors are yours to open, whenever you like."
      : "Pick a day. The next door opens at midnight, your time.";

  if (dialog.open && openDay > count) dialog.close();
  midnightTimer = setTimeout(refreshDate, nextLocalMidnight(now).getTime() - now.getTime());
}

function openSong(song, button) {
  // Recheck the device date here: the clock may have changed since rendering.
  refreshDate();
  if (song.day > unlockedDays(new Date()) || dialog.open) return;

  openDay = song.day;
  originCard = button;
  document.querySelector("#dialog-day").textContent = `December ${song.day}, 2026`;
  title.textContent = song.isDraft ? "Song not added yet" : song.title;
  artist.hidden = song.isDraft;
  artist.textContent = song.isDraft ? "" : song.artist;
  facts.hidden = song.isDraft;
  document.querySelector("#song-year").textContent = song.isDraft ? "" : song.releaseYear;
  document.querySelector("#song-category").textContent = song.isDraft ? "" : categoryLabels[song.category];
  draftMessage.hidden = !song.isDraft;
  notes.textContent = song.isDraft ? "" : song.notes;
  notes.hidden = song.isDraft || !song.notes;
  thumbnailError.hidden = true;
  preview.replaceChildren();
  preview.hidden = song.isDraft;
  youtubeLink.hidden = song.isDraft;
  youtubeLink.removeAttribute("href");

  if (!song.isDraft) {
    youtubeLink.href = song.video.url;
    const link = document.createElement("a");
    link.className = "thumbnail-link";
    link.href = song.video.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const image = document.createElement("img");
    image.alt = `Watch ${song.title} by ${song.artist} on YouTube (opens in a new tab)`;
    image.width = 480;
    image.height = 360;
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => {
      if (openDay !== song.day || !image.isConnected) return;
      preview.hidden = true;
      thumbnailError.hidden = false;
    }, { once: true });
    image.src = song.video.thumbnailUrl;
    link.append(image);
    preview.append(link);
  }

  dialog.showModal();
  dialog.scrollTop = 0;
  document.querySelector("#close-dialog").focus();
}

dialog.addEventListener("close", () => {
  preview.replaceChildren();
  youtubeLink.removeAttribute("href");
  openDay = null;
  if (originCard && !originCard.disabled) originCard.focus({ preventScroll: true });
  else heading.focus({ preventScroll: true });
  originCard = null;
});

document.querySelector("#retry").addEventListener("click", () => window.location.reload());

async function loadCalendar() {
  try {
    const response = await fetch("./songs.json", { cache: "no-cache", signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Couldn't load songs.json (HTTP ${response.status}).`);
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error("songs.json isn't valid JSON. Check its commas, quotes, and brackets.");
    }
    const songs = validateSongs(data);
    const fragment = document.createDocumentFragment();
    buttons = songs.map((song) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "day";
      button.dataset.day = song.day;
      button.setAttribute("aria-haspopup", "dialog");
      button.setAttribute("aria-controls", "song-dialog");
      const number = document.createElement("span");
      number.className = "day-number";
      number.textContent = song.day;
      number.setAttribute("aria-hidden", "true");
      const state = document.createElement("span");
      state.className = "day-state";
      state.setAttribute("aria-hidden", "true");
      button.append(number, state);
      button.addEventListener("click", () => openSong(song, button));
      item.append(button);
      fragment.append(item);
      return button;
    });
    calendar.replaceChildren(fragment);
    document.querySelector("#load-status").hidden = true;
    section.hidden = false;
    refreshDate();
    window.addEventListener("focus", refreshDate);
    window.addEventListener("pageshow", refreshDate);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") refreshDate();
    });
  } catch (error) {
    document.querySelector("#load-status").hidden = true;
    document.querySelector("#error-detail").textContent = error.message;
    document.querySelector("#load-error").hidden = false;
  }
}

loadCalendar();
