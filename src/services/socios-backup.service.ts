import {BindingKey, inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {Coopesocios, Userslogin} from '../models';
import {CoopesociosRepository, UsersloginRepository} from '../repositories';
import {BulkBatcher, ChunkBuilder} from './backup-chunks';
import {
  BulkWriteError,
  CLOUDANT_CLIENT,
  CloudantClient,
} from './cloudant.service';

export interface BackupConfig {
  enabled: boolean;
  /** 6-field cron expression (with seconds), server clock */
  cron: string;
  retentionDays: number;
  /** Cloudant database (created manually) */
  database: string;
}

export const BACKUP_CONFIG = BindingKey.create<BackupConfig>('config.backup');
export const SOCIOS_BACKUP_SERVICE = BindingKey.create<SociosBackupService>(
  'services.SociosBackupService',
);

/** Rows read from DB2 per query */
export const PAGE_SIZE = 2000;
/** Documents listed per `_all_docs` request when applying retention */
const RETENTION_PAGE_SIZE = 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Ids of backup documents start with the run id: `2026-12-21T12:00:00Z:` */
const BACKUP_DOC_ID = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z:/;

export type BackupTable = 'COOPESOCIOS' | 'USERSLOGIN';

type Row = Record<string, unknown>;

export interface TableSummary {
  rows: number;
  chunks: number;
  chunkIds: string[];
}

export interface BackupResult {
  runId: string;
  status: 'complete' | 'failed' | 'skipped';
  reason?: string;
  tables?: Partial<Record<BackupTable, TableSummary>>;
  deleted?: number;
}

/** UTC run id, to the second: `2026-12-21T12:00:00Z` */
export function toRunId(date: Date): string {
  return date.toISOString().slice(0, 19) + 'Z';
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function toPlain(row: object): Row {
  const toJSON = (row as {toJSON?: () => Row}).toJSON;
  return typeof toJSON === 'function' ? toJSON.call(row) : {...row};
}

/**
 * Backs up COOPESOCIOS and USERSLOGIN to Cloudant as JSON chunk documents
 * plus a manifest per run, then deletes backups older than the retention.
 * Any failure stops only the backup run: `run()` never rejects.
 */
export class SociosBackupService {
  private running = false;

  constructor(
    @repository(CoopesociosRepository)
    private coopesocios: CoopesociosRepository,
    @repository(UsersloginRepository)
    private userslogin: UsersloginRepository,
    @inject(CLOUDANT_CLIENT) private cloudant: CloudantClient,
    @inject(BACKUP_CONFIG) private config: BackupConfig,
  ) {}

  async run(now: Date = new Date()): Promise<BackupResult> {
    const runId = toRunId(now);
    if (this.running) {
      return this.skip(runId, 'the previous backup is still running');
    }
    this.running = true;
    try {
      return await this.backup(runId, now);
    } catch (err) {
      // Defensive: backup() handles its errors, but a rejection must never escape
      console.error(`[backup ${runId}] unexpected error:`, errorMessage(err));
      return {runId, status: 'failed', reason: errorMessage(err)};
    } finally {
      this.running = false;
    }
  }

  private async backup(runId: string, now: Date): Promise<BackupResult> {
    const db = this.config.database;
    const manifestId = `${runId}:manifest`;

    // 1. Pre-checks: nothing is written or deleted if any of them fails
    try {
      await this.coopesocios.count();
      await this.userslogin.count();
    } catch (err) {
      return this.skip(
        runId,
        `DB2 tables cannot be read: ${errorMessage(err)}`,
      );
    }
    try {
      await this.cloudant.databaseInformation(db);
      const existing = await this.cloudant.listDocIds(db, {
        startKey: manifestId,
        endKey: manifestId,
      });
      if (existing.length > 0) {
        return this.skip(
          runId,
          'this run was already done by another instance',
        );
      }
    } catch (err) {
      return this.skip(
        runId,
        `Cloudant database ${db} is not available: ${errorMessage(err)}`,
      );
    }

    // 2. Copy the tables
    console.log(`[backup ${runId}] started`);
    const startedAt = new Date().toISOString();
    const tables: Partial<Record<BackupTable, TableSummary>> = {};
    try {
      tables.COOPESOCIOS = await this.copyTable(
        runId,
        'COOPESOCIOS',
        this.coopesociosPages(),
      );
      tables.USERSLOGIN = await this.copyTable(
        runId,
        'USERSLOGIN',
        this.usersloginPages(),
      );
    } catch (err) {
      if (err instanceof BulkWriteError && err.conflict) {
        // Another instance is writing the same run: leave its documents alone
        return this.skip(runId, 'this run is being done by another instance');
      }
      const reason = errorMessage(err);
      console.error(`[backup ${runId}] failed:`, reason);
      await this.writeManifest(manifestId, runId, startedAt, tables, reason);
      return {runId, status: 'failed', reason, tables};
    }

    // 3. Manifest, written last: the run is complete only when it exists
    try {
      await this.writeManifest(manifestId, runId, startedAt, tables);
    } catch (err) {
      const reason = `manifest not written: ${errorMessage(err)}`;
      console.error(`[backup ${runId}] failed:`, reason);
      return {runId, status: 'failed', reason, tables};
    }
    console.log(
      `[backup ${runId}] complete: COOPESOCIOS ${tables.COOPESOCIOS?.rows} rows, ` +
        `USERSLOGIN ${tables.USERSLOGIN?.rows} rows`,
    );

    // 4. Retention, only after a complete backup
    let deleted: number | undefined;
    try {
      deleted = await this.deleteOlderThan(now);
      if (deleted > 0) {
        console.log(`[backup ${runId}] deleted ${deleted} old documents`);
      }
    } catch (err) {
      console.error(
        `[backup ${runId}] retention failed (retried next run):`,
        errorMessage(err),
      );
    }
    return {runId, status: 'complete', tables, deleted};
  }

  private skip(runId: string, reason: string): BackupResult {
    console.error(`[backup ${runId}] skipped: ${reason}`);
    return {runId, status: 'skipped', reason};
  }

  /** Streams the pages of a table into chunk documents and bulk requests. */
  private async copyTable(
    runId: string,
    table: BackupTable,
    pages: AsyncIterable<object[]>,
  ): Promise<TableSummary> {
    const db = this.config.database;
    const summary: TableSummary = {rows: 0, chunks: 0, chunkIds: []};
    const chunks = new ChunkBuilder<Row>();
    const batcher = new BulkBatcher<Row>(async docs => {
      await this.cloudant.bulkWrite(db, docs);
    });

    const addChunk = async (rows: Row[]) => {
      summary.chunks++;
      const id = `${runId}:${table}:${String(summary.chunks).padStart(4, '0')}`;
      summary.chunkIds.push(id);
      await batcher.add({
        _id: id,
        type: 'chunk',
        runId,
        table,
        chunk: summary.chunks,
        rows,
      });
    };

    for await (const page of pages) {
      for (const row of page) {
        summary.rows++;
        const full = chunks.add(toPlain(row));
        if (full) await addChunk(full);
      }
    }
    const last = chunks.flush();
    if (last) await addChunk(last);
    await batcher.flush();
    return summary;
  }

  /** COOPESOCIOS in primary key order, one page per query (keyset paging). */
  private async *coopesociosPages(): AsyncGenerator<Coopesocios[]> {
    let lastUuid: string | undefined;
    for (;;) {
      const page = await this.coopesocios.find({
        where: lastUuid === undefined ? undefined : {uuid: {gt: lastUuid}},
        order: ['uuid ASC'],
        limit: PAGE_SIZE,
      });
      if (page.length > 0) yield page;
      if (page.length < PAGE_SIZE) return;
      lastUuid = page[page.length - 1].uuid;
    }
  }

  /**
   * USERSLOGIN in primary key order (EMAILEMPLEADO, FECLOGIN), up to the
   * latest login when the copy starts, so logins during the run are left out.
   */
  private async *usersloginPages(): AsyncGenerator<Userslogin[]> {
    const latest = await this.userslogin.findOne({
      order: ['feclogin DESC'],
    });
    if (!latest?.feclogin) return;
    const upTo = {feclogin: {lte: latest.feclogin}};

    let last: Userslogin | undefined;
    for (;;) {
      const after = last && {
        or: [
          {emailempleado: {gt: last.emailempleado}},
          {
            and: [
              {emailempleado: last.emailempleado},
              {feclogin: {gt: last.feclogin}},
            ],
          },
        ],
      };
      const page = await this.userslogin.find({
        where: after ? {and: [upTo, after]} : upTo,
        order: ['emailempleado ASC', 'feclogin ASC'],
        limit: PAGE_SIZE,
      });
      if (page.length > 0) yield page;
      if (page.length < PAGE_SIZE) return;
      last = page[page.length - 1];
    }
  }

  private async writeManifest(
    manifestId: string,
    runId: string,
    startedAt: string,
    tables: Partial<Record<BackupTable, TableSummary>>,
    error?: string,
  ): Promise<void> {
    const manifest: Row = {
      _id: manifestId,
      type: 'manifest',
      runId,
      status: error ? 'failed' : 'complete',
      startedAt,
      finishedAt: new Date().toISOString(),
      tables,
    };
    if (!error) {
      await this.cloudant.bulkWrite(this.config.database, [manifest]);
      return;
    }
    manifest.error = error;
    try {
      await this.cloudant.bulkWrite(this.config.database, [manifest]);
    } catch (err) {
      console.error(
        `[backup ${runId}] failed manifest not written:`,
        errorMessage(err),
      );
    }
  }

  /**
   * Deletes the backup documents (chunks and manifests, of any status) of
   * runs older than the retention. Returns the number of deleted documents.
   */
  private async deleteOlderThan(now: Date): Promise<number> {
    const db = this.config.database;
    const cutoff = toRunId(
      new Date(now.getTime() - this.config.retentionDays * DAY_MS),
    );
    let deleted = 0;
    let startKey = '0';
    for (;;) {
      // Ids sort by run date; `cutoff` itself sorts before its own documents
      const page = await this.cloudant.listDocIds(db, {
        startKey,
        endKey: cutoff,
        limit: RETENTION_PAGE_SIZE,
      });
      const old = page.filter(d => BACKUP_DOC_ID.test(d.id) && d.id < cutoff);
      if (old.length > 0) {
        await this.cloudant.bulkWrite(
          db,
          old.map(d => ({_id: d.id, _rev: d.rev, _deleted: true})),
        );
        deleted += old.length;
      }
      if (page.length < RETENTION_PAGE_SIZE) return deleted;
      startKey = page[page.length - 1].id + '\u0000';
    }
  }
}
