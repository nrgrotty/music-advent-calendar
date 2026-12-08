import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { nextLocalMidnight, parseYouTubeUrl, unlockedDays, validateSongs } from "../calendar.mjs";

function completeSongs() {
  return Array.from({ length: 24 }, (_, index) => ({
    day: index + 1,
    title: `Song ${index + 1}`,
    artist: "Example artist",
    releaseYear: 1984,
    category: "classic",
    youtubeUrl: "https://youtu.be/dQw4w9WgXcQ?si=example",
  }));
}

test("local date boundaries unlock days once and never reset", () => {
  const cases = [
    [new Date(2025, 11, 24), 0],
    [new Date(2026, 0, 1), 0],
    [new Date(2026, 10, 30, 23, 59, 59, 999), 0],
    [new Date(2026, 11, 1), 1],
    [new Date(2026, 11, 8), 8],
    [new Date(2026, 11, 23, 23, 59, 59, 999), 23],
    [new Date(2026, 11, 24), 24],
    [new Date(2026, 11, 25), 24],
    [new Date(2026, 11, 31), 24],
    [new Date(2027, 0, 1), 24],
    [new Date(2027, 11, 1), 24],
  ];
  for (const [date, count] of cases) assert.equal(unlockedDays(date), count, date.toString());
  for (let day = 1; day <= 31; day++) {
    assert.equal(unlockedDays(new Date(2026, 11, day, 12)), Math.min(day, 24));
  }
});

test("next midnight uses the local calendar, including month/year and DST boundaries", () => {
  for (const date of [
    new Date(2026, 10, 30, 23, 59, 59),
    new Date(2026, 11, 31, 12),
    new Date(2026, 2, 8),
    new Date(2026, 10, 1),
  ]) {
    const expected = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
    assert.equal(nextLocalMidnight(date).getTime(), expected.getTime());
    assert.equal(nextLocalMidnight(date).getHours(), 0);
    assert.ok(nextLocalMidnight(date) > date);
  }
});

test("date helpers reject invalid dates", () => {
  for (const value of [new Date(NaN), "2026-12-08", null, undefined]) {
    assert.throws(() => unlockedDays(value), /valid Date/);
    assert.throws(() => nextLocalMidnight(value), /valid Date/);
  }
});

test("YouTube links normalize supported hosts and sharing parameters", () => {
  for (const url of [
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "http://youtube.com/watch?t=20&v=dQw4w9WgXcQ&list=example#part",
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ&feature=share",
    "https://music.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ?si=example&t=3",
    " https://www.youtu.be/dQw4w9WgXcQ/ ",
  ]) {
    assert.deepEqual(parseYouTubeUrl(url), {
      videoId: "dQw4w9WgXcQ",
      url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    });
  }
  assert.equal(parseYouTubeUrl("https://youtu.be/a_b-C012345").videoId, "a_b-C012345");
});

test("YouTube parsing rejects bad IDs, lookalikes, credentials, and unsupported URLs", () => {
  for (const url of [
    "", null, 123, "not a URL",
    "javascript:alert(1)", "ftp://youtu.be/dQw4w9WgXcQ",
    "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ",
    "https://evil-youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be.evil.example/dQw4w9WgXcQ",
    "https://youtube.com@evil.example/watch?v=dQw4w9WgXcQ",
    "https://name:password@youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtube.com:8080/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/short", "https://youtu.be/dQw4w9WgXcQEXTRA",
    "https://youtu.be/dQw4w9WgXcQ/extra",
    "https://youtube.com/watch?v=dQw4w9WgX!Q",
    "https://youtube.com/watch?v=dQw4w9WgXcQ&v=a_b-C012345",
    "https://youtube.com/watch", "https://youtube.com/embed/dQw4w9WgXcQ",
    "https://youtube.com/shorts/dQw4w9WgXcQ",
  ]) assert.throws(() => parseYouTubeUrl(url), /YouTube/);
});

test("complete entries sort by day without mutating input; notes are optional plain text", () => {
  const entries = completeSongs().reverse();
  entries[0].notes = "  <b>Not HTML</b>\nAnother line  ";
  const songs = validateSongs(entries);
  assert.deepEqual(songs.map((song) => song.day), Array.from({ length: 24 }, (_, i) => i + 1));
  assert.equal(entries[0].day, 24);
  assert.equal(songs[0].notes, "");
  assert.equal(songs[23].notes, "<b>Not HTML</b>\nAnother line");
  assert.ok(songs.every((song) => !song.isDraft && song.video));
});

test("intentional drafts and partial drafts are incomplete, not malformed", () => {
  const entries = completeSongs();
  entries[0].releaseYear = null;
  entries[0].youtubeUrl = "";
  entries[1].releaseYear = null;
  entries[2].youtubeUrl = "   ";
  const songs = validateSongs(entries);
  assert.ok(songs.slice(0, 3).every((song) => song.isDraft));
  assert.equal(songs[0].video, null);
  assert.equal(songs[2].video, null);
  assert.equal(songs[3].isDraft, false);
});

test("coverage rejects missing, duplicate, noninteger, and out-of-range days", () => {
  for (const data of [null, {}, [], completeSongs().slice(1), [...completeSongs(), completeSongs()[0]]]) {
    assert.throws(() => validateSongs(data), /exactly 24/);
  }
  const entries = completeSongs();
  entries[23].day = 1;
  assert.throws(() => validateSongs(entries), /Day 1 is duplicated/);
  for (const day of [0, 25, -1, 1.5, "1", null, undefined]) {
    const invalid = completeSongs();
    invalid[0].day = day;
    assert.throws(() => validateSongs(invalid), /day must be an integer/);
  }
});

test("malformed fields fail with a useful entry or day error", () => {
  for (const entry of [null, [], "song"]) {
    const entries = completeSongs();
    entries[0] = entry;
    assert.throws(() => validateSongs(entries), /Entry 1 must be a song object/);
  }
  const cases = {
    title: [null, 1, "", "  ", undefined],
    artist: [null, [], "", undefined],
    releaseYear: [0, -1, "1984", 1.5, undefined, Infinity],
    category: ["pop", "Classic", null, 1, undefined],
    youtubeUrl: [null, 1, undefined, "bad", "javascript:alert(1)"],
    notes: [null, 1, []],
  };
  for (const [field, values] of Object.entries(cases)) {
    for (const value of values) {
      const entries = completeSongs();
      entries[0][field] = value;
      assert.throws(() => validateSongs(entries), /Day 1:/, `${field}: ${value}`);
    }
  }
  for (const category of ["classic", "christmas", "modern"]) {
    const entries = completeSongs();
    entries[0].category = category;
    assert.equal(validateSongs(entries)[0].category, category);
  }
});

test("the actual songs.json contains all 24 valid entries, allowing initial drafts", async () => {
  const data = JSON.parse(await readFile(new URL("../songs.json", import.meta.url), "utf8"));
  const songs = validateSongs(data);
  assert.equal(songs.length, 24);
  assert.equal(songs[0].day, 1);
  assert.equal(songs[23].day, 24);
});
