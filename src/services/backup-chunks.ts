// Size-based batching for the Cloudant backup. Cloudant limits a document to
// 1 MB and a request to ~11 MB, so rows are grouped by their JSON size (UTF-8
// bytes, not characters) and documents are grouped into bulk requests.

/** Maximum JSON size of the rows of one document (margin for the envelope). */
export const MAX_DOC_ROWS_BYTES = 800_000;

/** Maximum JSON size of the documents of one `_bulk_docs` request. */
export const MAX_REQUEST_BYTES = 8_000_000;

export function jsonBytes(value: unknown): number {
  return Buffer.byteLength(JSON.stringify(value), 'utf8');
}

/**
 * Groups rows into chunks whose JSON array is at most `maxBytes`. Rows keep
 * their order; a single row larger than `maxBytes` is an error.
 */
export class ChunkBuilder<T> {
  private rows: T[] = [];
  // Size of the JSON array of the current rows ("[" + rows + commas + "]")
  private bytes = 2;

  constructor(private readonly maxBytes = MAX_DOC_ROWS_BYTES) {}

  /** Adds a row; returns the previous chunk when this row starts a new one. */
  add(row: T): T[] | undefined {
    const size = jsonBytes(row);
    if (size + 2 > this.maxBytes) {
      throw new Error(
        `A row of ${size} bytes exceeds the ${this.maxBytes}-byte document limit`,
      );
    }
    const extra = this.rows.length > 0 ? size + 1 : size;
    let full: T[] | undefined;
    if (this.rows.length > 0 && this.bytes + extra > this.maxBytes) {
      full = this.take();
    }
    this.bytes += this.rows.length > 0 ? size + 1 : size;
    this.rows.push(row);
    return full;
  }

  /** Returns the pending rows (if any) as the last chunk. */
  flush(): T[] | undefined {
    return this.rows.length > 0 ? this.take() : undefined;
  }

  private take(): T[] {
    const rows = this.rows;
    this.rows = [];
    this.bytes = 2;
    return rows;
  }
}

/**
 * Queues documents and sends them in requests of at most `maxBytes`. Every
 * document is sent exactly once, whole.
 */
export class BulkBatcher<D> {
  private docs: D[] = [];
  private bytes = 0;

  constructor(
    private readonly send: (docs: D[]) => Promise<void>,
    private readonly maxBytes = MAX_REQUEST_BYTES,
  ) {}

  async add(doc: D): Promise<void> {
    const size = jsonBytes(doc);
    if (this.docs.length > 0 && this.bytes + size > this.maxBytes) {
      await this.flush();
    }
    this.docs.push(doc);
    this.bytes += size;
  }

  async flush(): Promise<void> {
    if (this.docs.length === 0) return;
    const docs = this.docs;
    this.docs = [];
    this.bytes = 0;
    await this.send(docs);
  }
}
