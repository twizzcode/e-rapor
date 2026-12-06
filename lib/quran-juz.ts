export type QuranSurah = {
  nomor: number
  namaLatin: string
  jumlahAyat: number
}

// Standard Madani mushaf Juz starting points. Surahs crossing a boundary appear in both Juz.
const juzStarts: [number, number][] = [
  [1, 1],
  [2, 142],
  [2, 253],
  [3, 93],
  [4, 24],
  [4, 148],
  [5, 82],
  [6, 111],
  [7, 88],
  [8, 41],
  [9, 93],
  [11, 6],
  [12, 53],
  [15, 1],
  [17, 1],
  [18, 75],
  [21, 1],
  [23, 1],
  [25, 21],
  [27, 56],
  [29, 46],
  [33, 31],
  [36, 28],
  [39, 32],
  [41, 47],
  [46, 1],
  [51, 31],
  [58, 1],
  [67, 1],
  [78, 1],
]

export const descendingJuz = Array.from(
  { length: 30 },
  (_, index) => 30 - index
)

export function juzVerseRange(surah: QuranSurah, juz: number) {
  const start = juzStarts[juz - 1]
  const next = juzStarts[juz]
  const first = start?.[0] === surah.nomor ? start[1] : 1
  const last = next?.[0] === surah.nomor ? next[1] - 1 : surah.jumlahAyat
  return `${first} - ${last}`
}

export function searchJuzSurahs(surahs: QuranSurah[], query: string) {
  const normalize = (text: string) =>
    text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")
  const term = normalize(query)
  if (!term) return []
  return descendingJuz.flatMap((juz) =>
    surahsForJuz(surahs, juz)
      .filter(
        (surah) =>
          term === `juz${juz}` ||
          term === String(surah.nomor) ||
          normalize(surah.namaLatin).includes(term)
      )
      .map((surah) => ({ juz, surah }))
  )
}

export function surahsForJuz(surahs: QuranSurah[], juz: number) {
  const start = juzStarts[juz - 1]
  const next = juzStarts[juz]
  if (!start) return []
  return surahs.filter((surah) => {
    if (surah.nomor < start[0] || (next && surah.nomor > next[0])) return false
    if (surah.nomor === start[0] && surah.jumlahAyat < start[1]) return false
    return !(next && surah.nomor === next[0] && next[1] === 1)
  })
}
