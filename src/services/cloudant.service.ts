import {
  BasicAuthenticator,
  CloudantV1,
  IamAuthenticator,
} from '@ibm-cloud/cloudant';
import {HttpErrors} from '@loopback/rest';

export const CLOUDANT_CLIENT = 'services.CloudantClient';

export interface CloudantClientConfig {
  url?: string;
  // IAM API key (preferred). When set, username/password are ignored.
  apikey?: string;
  // Legacy Cloudant credentials (Basic auth)
  username?: string;
  password?: string;
}

/** Subset of the SDK used by this service (allows faking it in tests). */
export type CloudantApi = Pick<
  CloudantV1,
  | 'postAllDocs'
  | 'postBulkDocs'
  | 'getDatabaseInformation'
  | 'postFind'
  | 'getDocument'
  | 'postDocument'
  | 'putDocument'
  | 'deleteDocument'
>;

type JsonObject = CloudantV1.JsonObject;

/** Some documents of a `_bulk_docs` request were not written. */
export class BulkWriteError extends Error {
  /** True when every failed document was a revision conflict. */
  readonly conflict: boolean;

  constructor(
    total: number,
    readonly failed: CloudantV1.DocumentResult[],
  ) {
    const first = failed[0];
    super(
      `_bulk_docs failed for ${failed.length || 'some'} of ${total} documents` +
        (first
          ? ` (first: ${first.id}: ${first.error} ${first.reason ?? ''})`
          : ''),
    );
    this.name = 'BulkWriteError';
    this.conflict =
      failed.length > 0 && failed.every(r => r.error === 'conflict');
  }
}

const TIMEOUT_MS = 15000;
// Bulk writes carry up to a few MB per request
const BULK_TIMEOUT_MS = 60000;

// Mango (_find) body keys accepted from the UI, mapped to the SDK parameter names
const FIND_KEYS: Record<string, keyof CloudantV1.PostFindParams> = {
  selector: 'selector',
  fields: 'fields',
  sort: 'sort',
  limit: 'limit',
  skip: 'skip',
  bookmark: 'bookmark',
  conflicts: 'conflicts',
  r: 'r',
  stable: 'stable',
  update: 'update',
  ['use_index']: 'useIndex',
  ['execution_stats']: 'executionStats',
  ['allow_fallback']: 'allowFallback',
};

/** Builds an SDK instance for the given URL and authenticator. */
export function buildCloudantService(
  url: string,
  authenticator: BasicAuthenticator | IamAuthenticator,
): CloudantV1 {
  const service = new CloudantV1({authenticator});
  service.setServiceUrl(url.replace(/\/+$/, ''));
  return service;
}

/**
 * Creates the Cloudant SDK client from the server configuration, or
 * `undefined` when Cloudant is not configured correctly (HTTPS URL plus
 * either an IAM API key or username/password).
 */
export function createCloudantApi(
  config: CloudantClientConfig,
): CloudantApi | undefined {
  const {url, apikey, username, password} = config;
  if (!url?.startsWith('https://')) return undefined;
  if (apikey) {
    return buildCloudantService(url, new IamAuthenticator({apikey}));
  }
  if (username && password) {
    return buildCloudantService(
      url,
      new BasicAuthenticator({username, password}),
    );
  }
  return undefined;
}

/**
 * Cloudant access through the official IBM Cloud SDK. Credentials come from
 * the server environment only, they are never exposed to the UI.
 */
export class CloudantClient {
  constructor(private readonly api: CloudantApi | undefined) {}

  allDocs(db: string, includeDocs: boolean): Promise<unknown> {
    return this.call((api, signal) =>
      api.postAllDocs({db, includeDocs, signal}),
    );
  }

  find(db: string, query: object): Promise<unknown> {
    const params = toFindParams(query);
    return this.call((api, signal) => api.postFind({db, ...params, signal}));
  }

  getDocument(db: string, docId: string): Promise<unknown> {
    return this.call((api, signal) => api.getDocument({db, docId, signal}));
  }

  createDocument(db: string, document: object): Promise<unknown> {
    return this.call((api, signal) => api.postDocument({db, document, signal}));
  }

  replaceDocument(
    db: string,
    docId: string,
    document: object,
  ): Promise<unknown> {
    return this.call((api, signal) =>
      api.putDocument({db, docId, document, signal}),
    );
  }

  deleteDocument(db: string, docId: string, rev: string): Promise<unknown> {
    return this.call((api, signal) =>
      api.deleteDocument({db, docId, rev, signal}),
    );
  }

  /** Whether Cloudant credentials are configured. */
  get configured(): boolean {
    return this.api !== undefined;
  }

  /**
   * Returns the database information, failing when the database does not
   * exist or cannot be read. For internal jobs: errors are not mapped to HTTP.
   */
  async databaseInformation(
    db: string,
  ): Promise<CloudantV1.DatabaseInformation> {
    const api = this.requireApi();
    const response = await api.getDatabaseInformation({
      db,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.result;
  }

  /**
   * Document ids (and revisions) in the given id range, without the
   * documents. For internal jobs: errors are not mapped to HTTP.
   */
  async listDocIds(
    db: string,
    range: {startKey?: string; endKey?: string; limit?: number},
  ): Promise<Array<{id: string; rev: string}>> {
    const api = this.requireApi();
    const response = await api.postAllDocs({
      db,
      ...range,
      includeDocs: false,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.result.rows
      .filter(row => row.value?.rev)
      .map(row => ({id: row.id ?? row.key, rev: row.value!.rev}));
  }

  /**
   * Writes documents with `_bulk_docs` and returns the new revisions by id.
   * Cloudant answers 201 even when some documents fail, so every
   * per-document result is checked: any failure rejects with a
   * {@link BulkWriteError}. For internal jobs: errors are not mapped to HTTP.
   */
  async bulkWrite(
    db: string,
    docs: JsonObject[],
  ): Promise<Map<string, string>> {
    const api = this.requireApi();
    const response = await api.postBulkDocs({
      db,
      bulkDocs: {docs},
      signal: AbortSignal.timeout(BULK_TIMEOUT_MS),
    });
    const results = response.result ?? [];
    const failed = results.filter(r => r.error || !r.rev);
    if (failed.length > 0 || results.length !== docs.length) {
      throw new BulkWriteError(docs.length, failed);
    }
    return new Map(results.map(r => [r.id, r.rev!]));
  }

  private requireApi(): CloudantApi {
    if (!this.api) {
      throw new Error('Cloudant is not configured correctly');
    }
    return this.api;
  }

  private async call(
    fn: (
      api: CloudantApi,
      signal: AbortSignal,
    ) => Promise<CloudantV1.Response<unknown>>,
  ): Promise<unknown> {
    if (!this.api) {
      console.error('Cloudant is not configured correctly');
      throw new HttpErrors.ServiceUnavailable('Service unavailable');
    }

    let response: CloudantV1.Response<unknown>;
    try {
      response = await fn(this.api, AbortSignal.timeout(TIMEOUT_MS));
    } catch (err) {
      const status = (err as {status?: unknown}).status;
      if (typeof status === 'number' && status >= 400 && status < 500) {
        throw HttpErrors(status, 'Cloudant request failed');
      }
      console.error('Cloudant request error:', (err as Error).message);
      throw new HttpErrors.BadGateway('Bad gateway');
    }

    if (response.result === undefined || response.result === null) {
      throw new HttpErrors.BadGateway('Bad gateway');
    }
    return response.result;
  }
}

function toFindParams(query: object): Omit<CloudantV1.PostFindParams, 'db'> {
  const params: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(query)) {
    const name = FIND_KEYS[key];
    if (!name) {
      throw new HttpErrors.BadRequest(`Unsupported _find parameter: ${key}`);
    }
    // CouchDB accepts use_index as a string or an array; the SDK expects an array
    params[name] =
      name === 'useIndex' && typeof value === 'string' ? [value] : value;
  }
  const selector = params.selector;
  if (!selector || typeof selector !== 'object' || Array.isArray(selector)) {
    throw new HttpErrors.BadRequest('A selector object is required');
  }
  return params as {selector: JsonObject};
}
