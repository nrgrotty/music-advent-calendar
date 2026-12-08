const categories = new Set(["classic", "christmas", "modern"]);

function requireDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("Expected a valid Date.");
  }
}

export function unlockedDays(date) {
  requireDate(date);
  const year = date.getFullYear();
  if (year < 2026 || (year === 2026 && date.getMonth() < 11)) return 0;
  if (year > 2026) return 24;
  return Math.min(date.getDate(), 24);
}

export function nextLocalMidnight(date) {
  requireDate(date);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
}

export function parseYouTubeUrl(value) {
  const message = "Use a YouTube watch or youtu.be link with an 11-character video ID.";
  if (typeof value !== "string") throw new Error(message);

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error(message);
  }
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.port) {
    throw new Error(message);
  }

  let videoId;
  if (["youtu.be", "www.youtu.be"].includes(url.hostname)) {
    videoId = /^\/([A-Za-z0-9_-]{11})\/?$/.exec(url.pathname)?.[1];
  } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(url.hostname)) {
    if (url.pathname === "/watch" && url.searchParams.getAll("v").length === 1) {
      videoId = url.searchParams.get("v");
    }
  }
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId ?? "")) throw new Error(message);

  return {
    videoId,
    url: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };
}

export function validateSongs(data) {
  if (!Array.isArray(data) || data.length !== 24) {
    throw new Error("songs.json must contain an array of exactly 24 songs, one for each day.");
  }

  const days = new Set();
  const songs = data.map((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`Entry ${index + 1} must be a song object.`);
    }
    const { day, title, artist, releaseYear, category, youtubeUrl, notes } = entry;
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      throw new Error(`Entry ${index + 1}: day must be an integer from 1 to 24.`);
    }
    if (days.has(day)) throw new Error(`Day ${day} is duplicated; include every day exactly once.`);
    days.add(day);

    for (const [field, value] of Object.entries({ title, artist })) {
      if (typeof value !== "string" || !value.trim()) {
        throw new Error(`Day ${day}: ${field} must be nonempty text.`);
      }
    }
    if (releaseYear !== null && (!Number.isInteger(releaseYear) || releaseYear <= 0)) {
      throw new Error(`Day ${day}: releaseYear must be a positive integer, or null for a draft.`);
    }
    if (!categories.has(category)) {
      throw new Error(`Day ${day}: category must be classic, christmas, or modern.`);
    }
    if (typeof youtubeUrl !== "string") {
      throw new Error(`Day ${day}: youtubeUrl must be text, or an empty string for a draft.`);
    }
    if (notes !== undefined && typeof notes !== "string") {
      throw new Error(`Day ${day}: notes must be text or omitted.`);
    }

    let video = null;
    if (youtubeUrl.trim()) {
      try {
        video = parseYouTubeUrl(youtubeUrl);
      } catch (error) {
        throw new Error(`Day ${day}: ${error.message}`);
      }
    }
    return {
      day,
      title: title.trim(),
      artist: artist.trim(),
      releaseYear,
      category,
      youtubeUrl: youtubeUrl.trim(),
      notes: notes?.trim() ?? "",
      video,
      isDraft: releaseYear === null || video === null,
    };
  });

  return songs.sort((a, b) => a.day - b.day);
}
