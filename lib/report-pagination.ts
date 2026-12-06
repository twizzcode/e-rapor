export function reportPageRanges(
  top: number,
  bottom: number,
  pageHeight: number,
  blocks: { top: number; bottom: number }[]
) {
  const pages: { top: number; bottom: number }[] = []
  while (top < bottom) {
    let end = Math.min(top + pageHeight, bottom)
    if (end < bottom) {
      let previous: number
      do {
        previous = end
        for (const block of blocks) {
          if (block.top > top && block.top < end && block.bottom > end) {
            end = block.top
          }
        }
      } while (end !== previous)
    }
    pages.push({ top, bottom: end })
    top = end
  }
  return pages
}
