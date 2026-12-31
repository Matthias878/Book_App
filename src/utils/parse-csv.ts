// path: src/utils/parse-csv.ts
/** Reads a table whose first row has the names of the columns. Returns the other rows by these names. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows = [['']];
  const append = (cell: string) => { rows.at(-1)![rows.at(-1)!.length - 1] += cell; };

  // Every second part was inside of quotes, where commas and line breaks belong to the text.
  const parts = text.replace(/^\uFEFF/, '').split('"');
  parts.forEach((part, index) => {
    // Two quotes in a row stand for one that belongs to the text.
    const isQuote = !part && index > 0 && index < parts.length - 1;

    if (index % 2) append(part);
    else if (isQuote) append('"');
    else {
      part.split(/\r?\n/).forEach((line, lineIndex) => {
        if (lineIndex) rows.push(['']);
        const [first, ...others] = line.split(',');
        append(first);
        rows.at(-1)!.push(...others);
      });
    }
  });

  const [columns, ...records] = rows;
  return records
    .filter(cells => cells.some(Boolean))
    .map(cells => Object.fromEntries(columns.map((column, index) => [column, cells[index] ?? ''])));
}
