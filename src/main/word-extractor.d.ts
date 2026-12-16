/** The few parts of `word-extractor` Fioca uses: the package ships no types. */
declare module 'word-extractor' {
  /** The text of a Word file, split by where it sits. */
  interface WordDocument {
    getBody(): string
    getFootnotes(): string
    getEndnotes(): string
    getHeaders(options?: { includeFooters?: boolean }): string
    getFooters(): string
    getAnnotations(): string
    getTextboxes(options?: { includeHeadersAndFooters?: boolean; includeBody?: boolean }): string
  }
  /** Reads a `.doc` (or `.docx`) from its bytes. */
  export default class WordExtractor {
    extract(source: Buffer | string): Promise<WordDocument>
  }
}
