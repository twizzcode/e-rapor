type Range = { top: number; bottom: number }

export function reportPageRanges(
  top: number,
  bottom: number,
  pageHeight: number,
  blocks: Range[],
  tables: { body: Range; heading: Range }[] = []
) {
  const pages: (Range & { heading?: Range })[] = []
  while (top < bottom) {
    const heading = tables.find(
      ({ body }) => top > body.top && top < body.bottom
    )?.heading
    const headingHeight = heading ? heading.bottom - heading.top : 0
    const repeatHeading =
      headingHeight > 0 && headingHeight < pageHeight ? heading : undefined
    let end = Math.min(
      top + pageHeight - (repeatHeading ? headingHeight : 0),
      bottom
    )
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
    pages.push({
      top,
      bottom: end,
      ...(repeatHeading && { heading: repeatHeading }),
    })
    top = end
  }
  return pages
}
