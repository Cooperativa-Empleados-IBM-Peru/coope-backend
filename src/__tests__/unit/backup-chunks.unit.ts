import {expect} from '@loopback/testlab';
import {
  BulkBatcher,
  ChunkBuilder,
  jsonBytes,
  MAX_DOC_ROWS_BYTES,
} from '../../services/backup-chunks';

function chunkAll<T>(rows: T[], maxBytes?: number): T[][] {
  const builder = new ChunkBuilder<T>(maxBytes);
  const chunks: T[][] = [];
  for (const row of rows) {
    const full = builder.add(row);
    if (full) chunks.push(full);
  }
  const last = builder.flush();
  if (last) chunks.push(last);
  return chunks;
}

describe('backup chunks', () => {
  it('measures UTF-8 bytes, not characters', () => {
    expect(jsonBytes('ñ')).to.equal(4); // "ñ" = quote + 2 bytes + quote
    expect(jsonBytes({a: 'áéíóú'})).to.equal(18);
  });

  it('keeps every chunk under the limit, every row once, in order', () => {
    const rows = Array.from({length: 3000}, (_, i) => ({
      i,
      nombre: 'Peña Núñez '.repeat(1 + (i % 40)),
    }));
    const chunks = chunkAll(rows, 50_000);
    expect(chunks.length).to.be.greaterThan(1);
    for (const chunk of chunks) {
      expect(jsonBytes(chunk)).to.be.belowOrEqual(50_000);
    }
    expect(chunks.flat()).to.eql(rows);
  });

  it('fills chunks close to the limit', () => {
    const rows = Array.from({length: 100}, (_, i) => ({i, s: 'x'.repeat(90)}));
    const chunks = chunkAll(rows, 1000);
    for (const chunk of chunks.slice(0, -1)) {
      const next = jsonBytes(chunk) + jsonBytes(rows[0]) + 1;
      expect(next).to.be.greaterThan(1000);
    }
  });

  it('uses the 800 KB default and fits real-sized tables in several chunks', () => {
    const row = {uuid: 'u'.repeat(40), datos: 'é'.repeat(900)};
    const chunks = chunkAll(Array.from({length: 2000}, () => row));
    expect(chunks.length).to.be.greaterThan(1);
    for (const chunk of chunks) {
      expect(jsonBytes(chunk)).to.be.belowOrEqual(MAX_DOC_ROWS_BYTES);
    }
  });

  it('returns no chunk for no rows', () => {
    expect(chunkAll([])).to.eql([]);
  });

  it('rejects a single row larger than the limit', () => {
    const builder = new ChunkBuilder<object>(100);
    expect(() => builder.add({s: 'x'.repeat(200)})).to.throw(
      /exceeds the 100-byte document limit/,
    );
  });

  it('splits bulk requests at the byte cap, sending each document once', async () => {
    const sent: Array<Array<{n: number}>> = [];
    const batcher = new BulkBatcher<{n: number; s: string}>(async docs => {
      sent.push(docs);
    }, 1000);
    const docs = Array.from({length: 25}, (_, n) => ({n, s: 'x'.repeat(150)}));
    for (const doc of docs) await batcher.add(doc);
    await batcher.flush();

    expect(sent.length).to.be.greaterThan(1);
    for (const request of sent) {
      expect(jsonBytes(request.flat())).to.be.belowOrEqual(1000 + 2);
    }
    expect(sent.flat().map(d => d.n)).to.eql(docs.map(d => d.n));
  });

  it('does not send an empty request', async () => {
    let calls = 0;
    const batcher = new BulkBatcher(async () => {
      calls++;
    });
    await batcher.flush();
    expect(calls).to.equal(0);
  });
});
