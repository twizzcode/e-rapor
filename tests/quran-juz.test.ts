import assert from "node:assert/strict"

import { juzVerseRange, searchJuzSurahs } from "../lib/quran-juz"

const baqarah = { nomor: 2, namaLatin: "Al-Baqarah", jumlahAyat: 286 }
const naba = { nomor: 78, namaLatin: "An-Naba'", jumlahAyat: 40 }
const surahs = [baqarah, naba]

assert.deepEqual(searchJuzSurahs(surahs, ""), [])
assert.deepEqual(searchJuzSurahs(surahs, "juz 30"), [{ juz: 30, surah: naba }])
assert.deepEqual(searchJuzSurahs(surahs, "an naba"), [{ juz: 30, surah: naba }])
assert.deepEqual(searchJuzSurahs(surahs, "78"), [{ juz: 30, surah: naba }])
assert.deepEqual(
  searchJuzSurahs(surahs, "Baqarah").map(({ juz }) => juz),
  [3, 2, 1]
)
assert.equal(juzVerseRange(baqarah, 2), "142 - 252")
assert.equal(juzVerseRange(naba, 30), "1 - 40")
