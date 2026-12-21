import {expect} from '@loopback/testlab';
import {BulkWriteError, CloudantClient} from '../../services/cloudant.service';
import {
  BackupConfig,
  PAGE_SIZE,
  SociosBackupService,
  toRunId,
} from '../../services/socios-backup.service';

type Row = Record<string, unknown>;
type Where = Record<string, unknown>;

const NOW = new Date('2026-12-21T12:00:00.000Z');
const RUN = '2026-12-21T12:00:00Z';
const DB = 'socios-backups';

/** Minimal evaluation of the LoopBack where filters used by the service. */
function matches(row: Row, where?: Where): boolean {
  if (!where) return true;
  return Object.entries(where).every(([key, cond]) => {
    if (key === 'and') return (cond as Where[]).every(w => matches(row, w));
    if (key === 'or') return (cond as Where[]).some(w => matches(row, w));
    const value = row[key] as string;
    if (cond && typeof cond === 'object') {
      const [[op, target]] = Object.entries(cond as Row) as [string, string][];
      if (op === 'gt') return value > target;
      if (op === 'lte') return value <= target;
      throw new Error(`unsupported operator ${op}`);
    }
    return value === cond;
  });
}

function sortBy(rows: Row[], order: string[]): Row[] {
  const keys = order.map(o => o.split(' ') as [string, string]);
  return [...rows].sort((a, b) => {
    for (const [key, dir] of keys) {
      const x = a[key] as string;
      const y = b[key] as string;
      if (x !== y) return (x < y ? -1 : 1) * (dir === 'DESC' ? -1 : 1);
    }
    return 0;
  });
}

function fakeRepository(rows: Row[], options: {fail?: boolean} = {}) {
  const queries: Array<{where?: Where; order: string[]; limit: number}> = [];
  return {
    queries,
    count: async () => {
      if (options.fail) throw new Error('SQL30081N connection refused');
      return {count: rows.length};
    },
    find: async (filter: {where?: Where; order: string[]; limit: number}) => {
      queries.push(filter);
      if (options.fail) throw new Error('SQL30081N connection refused');
      return sortBy(
        rows.filter(r => matches(r, filter.where)),
        filter.order,
      ).slice(0, filter.limit);
    },
    findOne: async (filter: {order: string[]}) =>
      sortBy(rows, filter.order)[0] ?? null,
  };
}

interface FakeCloudantOptions {
  missingDatabase?: boolean;
  docs?: Row[];
  /** Fail the bulk request number N (1-based) */
  failBulk?: number;
  conflictBulk?: number;
}

function fakeCloudant(options: FakeCloudantOptions = {}) {
  const docs = new Map<string, Row>(
    (options.docs ?? []).map(d => [d._id as string, {...d, _rev: '1-a'}]),
  );
  const requests: Row[][] = [];
  const client = {
    databaseInformation: async (db: string) => {
      if (options.missingDatabase || db !== DB) {
        throw Object.assign(new Error('Database does not exist.'), {
          status: 404,
        });
      }
      return {dbName: db};
    },
    listDocIds: async (
      db: string,
      range: {startKey?: string; endKey?: string; limit?: number},
    ) => {
      const ids = [...docs.keys()]
        .sort()
        .filter(
          id =>
            (range.startKey === undefined || id >= range.startKey) &&
            (range.endKey === undefined || id <= range.endKey),
        );
      return ids
        .slice(0, range.limit ?? ids.length)
        .map(id => ({id, rev: docs.get(id)!._rev as string}));
    },
    bulkWrite: async (db: string, batch: Row[]) => {
      requests.push(batch);
      if (options.failBulk === requests.length) {
        throw new BulkWriteError(batch.length, [
          {id: batch[0]._id as string, error: 'forbidden', reason: 'nope'},
        ]);
      }
      if (options.conflictBulk === requests.length) {
        throw new BulkWriteError(batch.length, [
          {id: batch[0]._id as string, error: 'conflict'},
        ]);
      }
      for (const doc of batch) {
        if (doc._deleted) docs.delete(doc._id as string);
        else docs.set(doc._id as string, {...doc, _rev: '1-b'});
      }
      return new Map(batch.map(d => [d._id as string, '1-b']));
    },
  };
  return {client, docs, requests};
}

function socio(i: number): Row {
  return {
    uuid: `uuid-${String(i).padStart(6, '0')}`,
    codempleado: `E${i}`,
    nombres: 'José Peña Núñez',
    direccion: 'Av. Javier Prado Este '.repeat(10),
    activo: i % 2 === 0,
  };
}

function login(i: number): Row {
  return {
    emailempleado: `user${i % 50}@ibm.com`.padEnd(70, ' '),
    feclogin: `2026-12-${String(1 + (i % 20)).padStart(2, '0')}-10.00.${String(i % 60).padStart(2, '0')}.${String(i).padStart(12, '0')}`,
  };
}

function givenService(
  options: {
    socios?: Row[];
    logins?: Row[];
    failDb2?: boolean;
    failUserslogin?: boolean;
    cloudant?: FakeCloudantOptions;
    config?: Partial<BackupConfig>;
  } = {},
) {
  const socios = fakeRepository(options.socios ?? [socio(1), socio(2)], {
    fail: options.failDb2,
  });
  const logins = fakeRepository(options.logins ?? [login(1), login(2)], {
    fail: options.failDb2 ?? options.failUserslogin,
  });
  const cloudant = fakeCloudant(options.cloudant);
  const config: BackupConfig = {
    enabled: true,
    cron: '0 0 */12 * * *',
    retentionDays: 45,
    database: DB,
    ...options.config,
  };
  const service = new SociosBackupService(
    socios as unknown as ConstructorParameters<typeof SociosBackupService>[0],
    logins as unknown as ConstructorParameters<typeof SociosBackupService>[1],
    cloudant.client as unknown as CloudantClient,
    config,
  );
  return {service, cloudant, socios, logins};
}

function chunksOf(docs: Map<string, Row>, table: string): Row[] {
  return [...docs.values()]
    .filter(d => d.type === 'chunk' && d.table === table)
    .sort((a, b) => (a._id as string).localeCompare(b._id as string));
}

describe('SociosBackupService', () => {
  let errors: unknown[][];
  const originalError = console.error;
  const originalLog = console.log;

  beforeEach(() => {
    errors = [];
    console.error = (...args: unknown[]) => errors.push(args);
    console.log = () => {};
  });
  afterEach(() => {
    console.error = originalError;
    console.log = originalLog;
  });

  it('uses UTC run ids to the second', () => {
    expect(toRunId(new Date('2026-12-21T07:00:00.123-05:00'))).to.equal(
      '2026-12-21T12:00:00Z',
    );
  });

  it('backs up both tables as chunks plus a complete manifest', async () => {
    const socios = Array.from({length: 5000}, (_, i) => socio(i));
    const logins = Array.from({length: 12000}, (_, i) => login(i));
    // Like production: each table is over the 1 MB Cloudant document limit
    expect(Buffer.byteLength(JSON.stringify(socios))).to.be.above(1_048_576);
    expect(Buffer.byteLength(JSON.stringify(logins))).to.be.above(1_048_576);
    const {service, cloudant} = givenService({socios, logins});

    const result = await service.run(NOW);

    expect(result.status).to.equal('complete');
    const socioChunks = chunksOf(cloudant.docs, 'COOPESOCIOS');
    const loginChunks = chunksOf(cloudant.docs, 'USERSLOGIN');
    expect(socioChunks.length).to.be.greaterThan(1);
    expect(loginChunks.length).to.be.greaterThan(1);
    expect(socioChunks.flatMap(c => c.rows as Row[])).to.eql(
      sortBy(socios, ['uuid ASC']),
    );
    expect(
      loginChunks.flatMap(c => c.rows as Row[]).map(r => JSON.stringify(r)),
    ).to.eql(
      sortBy(logins, ['emailempleado ASC', 'feclogin ASC']).map(r =>
        JSON.stringify(r),
      ),
    );
    for (const chunk of [...socioChunks, ...loginChunks]) {
      expect(Buffer.byteLength(JSON.stringify(chunk))).to.be.below(1_000_000);
      expect(chunk.runId).to.equal(RUN);
    }
    expect(socioChunks[0]._id).to.equal(`${RUN}:COOPESOCIOS:0001`);

    const manifest = cloudant.docs.get(`${RUN}:manifest`)!;
    expect(manifest).to.containDeep({
      type: 'manifest',
      runId: RUN,
      status: 'complete',
      tables: {
        COOPESOCIOS: {rows: 5000, chunks: socioChunks.length},
        USERSLOGIN: {rows: 12000, chunks: loginChunks.length},
      },
    });
    expect(
      (manifest.tables as Record<string, {chunkIds: string[]}>).COOPESOCIOS
        .chunkIds,
    ).to.eql(socioChunks.map(c => c._id));

    // The manifest is the last document written
    const lastRequest = cloudant.requests[cloudant.requests.length - 1];
    expect(lastRequest.map(d => d._id)).to.eql([`${RUN}:manifest`]);
    // No request goes over the bulk cap
    for (const request of cloudant.requests) {
      expect(Buffer.byteLength(JSON.stringify(request))).to.be.below(8_100_000);
    }
  });

  it('pages DB2 by primary key (keyset), without skip', async () => {
    const socios = Array.from({length: PAGE_SIZE * 2 + 5}, (_, i) => socio(i));
    const {service, socios: repo} = givenService({socios});
    await service.run(NOW);
    expect(repo.queries).to.have.length(3);
    expect(repo.queries[1].where).to.eql({
      uuid: {gt: socios[PAGE_SIZE - 1].uuid},
    });
    for (const q of repo.queries) expect(q).not.to.have.property('skip');
  });

  it('leaves out logins made after the copy starts', async () => {
    const logins = [login(1), login(2)];
    const {service, cloudant, logins: repo} = givenService({logins});
    const latest = sortBy(logins, ['feclogin DESC'])[0].feclogin as string;
    const find = repo.find;
    let first = true;
    repo.find = async filter => {
      if (first) {
        // A login arrives after the latest FECLOGIN was read
        logins.push({emailempleado: 'new@ibm.com', feclogin: '2099-01-01'});
        first = false;
      }
      return find(filter);
    };
    await service.run(NOW);
    const rows = chunksOf(cloudant.docs, 'USERSLOGIN').flatMap(
      c => c.rows as Row[],
    );
    expect(rows).to.have.length(2);
    expect(rows.every(r => (r.feclogin as string) <= latest)).to.be.true();
  });

  it('writes no chunk for an empty table', async () => {
    const {service, cloudant} = givenService({logins: []});
    const result = await service.run(NOW);
    expect(result.status).to.equal('complete');
    expect(chunksOf(cloudant.docs, 'USERSLOGIN')).to.eql([]);
    expect(cloudant.docs.get(`${RUN}:manifest`)).to.containDeep({
      tables: {USERSLOGIN: {rows: 0, chunks: 0}},
    });
  });

  it('stops only the backup when DB2 is not reachable', async () => {
    const old = {_id: '2026-01-01T00:00:00Z:manifest', type: 'manifest'};
    const {service, cloudant} = givenService({
      failDb2: true,
      cloudant: {docs: [old]},
    });
    const result = await service.run(NOW);
    expect(result.status).to.equal('skipped');
    expect(result.reason).to.match(/DB2 tables cannot be read/);
    expect(cloudant.requests).to.eql([]); // nothing written, nothing deleted
    expect(cloudant.docs.has(old._id)).to.be.true();
  });

  it('stops only the backup when one table cannot be read', async () => {
    const {service, cloudant} = givenService({failUserslogin: true});
    const result = await service.run(NOW);
    expect(result.status).to.equal('skipped');
    expect(cloudant.requests).to.eql([]);
  });

  it('stops when the socios-backups database does not exist', async () => {
    const {service, cloudant} = givenService({
      cloudant: {missingDatabase: true},
    });
    const result = await service.run(NOW);
    expect(result.status).to.equal('skipped');
    expect(result.reason).to.match(/socios-backups is not available/);
    expect(cloudant.requests).to.eql([]);
  });

  it('skips a run another instance already completed', async () => {
    const {service, cloudant} = givenService({
      cloudant: {docs: [{_id: `${RUN}:manifest`, type: 'manifest'}]},
    });
    const result = await service.run(NOW);
    expect(result.status).to.equal('skipped');
    expect(cloudant.requests).to.eql([]);
  });

  it('skips without a manifest when another instance writes the same run', async () => {
    const {service, cloudant} = givenService({cloudant: {conflictBulk: 1}});
    const result = await service.run(NOW);
    expect(result.status).to.equal('skipped');
    expect(cloudant.docs.has(`${RUN}:manifest`)).to.be.false();
  });

  it('writes a failed manifest and keeps old backups when a write fails', async () => {
    const old = {_id: '2026-01-01T00:00:00Z:manifest', type: 'manifest'};
    const {service, cloudant} = givenService({
      cloudant: {failBulk: 1, docs: [old]},
    });
    const result = await service.run(NOW);
    expect(result.status).to.equal('failed');
    expect(cloudant.docs.get(`${RUN}:manifest`)).to.containDeep({
      status: 'failed',
    });
    expect(
      (cloudant.docs.get(`${RUN}:manifest`)!.error as string).length,
    ).to.be.greaterThan(0);
    expect(cloudant.docs.has(old._id)).to.be.true(); // no retention
  });

  it('deletes only backups older than the retention, after a complete run', async () => {
    const keep = [
      '2026-11-06T12:00:00Z:manifest', // exactly 45 days old: kept
      '2026-12-01T00:00:00Z:COOPESOCIOS:0001',
      '2026-12-01T00:00:00Z:manifest',
      'notes-from-an-admin', // not a backup document
    ];
    const remove = [
      '2026-11-06T11:59:59Z:manifest',
      '2026-10-01T00:00:00Z:COOPESOCIOS:0001',
      '2026-10-01T00:00:00Z:USERSLOGIN:0001',
      '2026-10-01T00:00:00Z:manifest',
    ];
    const {service, cloudant} = givenService({
      cloudant: {docs: [...keep, ...remove].map(_id => ({_id}))},
    });

    const result = await service.run(NOW);

    expect(result).to.containDeep({status: 'complete', deleted: remove.length});
    for (const id of keep) expect(cloudant.docs.has(id)).to.be.true();
    for (const id of remove) expect(cloudant.docs.has(id)).to.be.false();
    expect(cloudant.docs.has(`${RUN}:manifest`)).to.be.true();
  });

  it('still reports a complete backup when retention fails', async () => {
    const {service, cloudant} = givenService({
      cloudant: {docs: [{_id: '2026-01-01T00:00:00Z:manifest'}]},
    });
    const write = cloudant.client.bulkWrite;
    cloudant.client.bulkWrite = async (db, batch) => {
      if (batch.some(d => d._deleted)) throw new Error('timeout');
      return write(db, batch);
    };
    const result = await service.run(NOW);
    expect(result.status).to.equal('complete');
    expect(errors.flat().join(' ')).to.match(/retention failed/);
  });

  it('skips a tick while the previous run is still running', async () => {
    const {service, socios} = givenService();
    let release!: () => void;
    const count = socios.count;
    socios.count = async () => {
      await new Promise<void>(resolve => (release = resolve));
      return count();
    };
    const first = service.run(NOW);
    const second = await service.run(new Date('2026-12-21T12:00:01Z'));
    expect(second.status).to.equal('skipped');
    expect(second.reason).to.match(/still running/);
    release();
    expect((await first).status).to.equal('complete');
  });

  it('never rejects', async () => {
    const {service, cloudant} = givenService();
    cloudant.client.databaseInformation = () => {
      throw new Error('sync failure');
    };
    await expect(service.run(NOW)).to.be.fulfilled();
  });
});
