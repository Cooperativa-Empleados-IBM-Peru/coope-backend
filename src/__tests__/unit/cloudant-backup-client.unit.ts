import {expect} from '@loopback/testlab';
import {
  BulkWriteError,
  CloudantApi,
  CloudantClient,
} from '../../services/cloudant.service';

function givenClient(result: unknown) {
  const calls: Array<{op: string; params: Record<string, unknown>}> = [];
  const op = (name: string) => async (params: Record<string, unknown>) => {
    calls.push({op: name, params});
    return {result};
  };
  const api = {
    postAllDocs: op('postAllDocs'),
    postBulkDocs: op('postBulkDocs'),
    getDatabaseInformation: op('getDatabaseInformation'),
  } as unknown as CloudantApi;
  return {calls, client: new CloudantClient(api)};
}

describe('CloudantClient (backup operations)', () => {
  it('returns the revisions of a fully written bulk request', async () => {
    const {calls, client} = givenClient([
      {id: 'a', rev: '1-x', ok: true},
      {id: 'b', rev: '1-y', ok: true},
    ]);
    const revs = await client.bulkWrite('socios-backups', [
      {_id: 'a'},
      {_id: 'b'},
    ]);
    expect([...revs]).to.eql([
      ['a', '1-x'],
      ['b', '1-y'],
    ]);
    expect(calls[0].op).to.equal('postBulkDocs');
    expect(calls[0].params.bulkDocs).to.eql({docs: [{_id: 'a'}, {_id: 'b'}]});
    expect(calls[0].params.signal).to.be.instanceOf(AbortSignal);
  });

  it('rejects when a document of the bulk request was not written (201 with errors)', async () => {
    const {client} = givenClient([
      {id: 'a', rev: '1-x', ok: true},
      {id: 'b', error: 'forbidden', reason: 'no write access'},
    ]);
    const err = await client
      .bulkWrite('socios-backups', [{_id: 'a'}, {_id: 'b'}])
      .catch(e => e);
    expect(err).to.be.instanceOf(BulkWriteError);
    expect(err.message).to.match(/1 of 2 documents.*b: forbidden/);
    expect(err.conflict).to.be.false();
  });

  it('flags a conflict-only failure', async () => {
    const {client} = givenClient([{id: 'a', error: 'conflict'}]);
    const err = await client.bulkWrite('db', [{_id: 'a'}]).catch(e => e);
    expect(err.conflict).to.be.true();
  });

  it('rejects when results are missing', async () => {
    const {client} = givenClient([{id: 'a', rev: '1-x', ok: true}]);
    await expect(
      client.bulkWrite('db', [{_id: 'a'}, {_id: 'b'}]),
    ).to.be.rejectedWith(BulkWriteError);
  });

  it('lists ids and revisions in a key range, without documents', async () => {
    const {calls, client} = givenClient({
      totalRows: 2,
      rows: [
        {id: 'a', key: 'a', value: {rev: '1-x'}},
        {id: 'b', key: 'b', value: {rev: '2-y'}},
      ],
    });
    const ids = await client.listDocIds('socios-backups', {
      startKey: 'a',
      endKey: 'z',
      limit: 10,
    });
    expect(ids).to.eql([
      {id: 'a', rev: '1-x'},
      {id: 'b', rev: '2-y'},
    ]);
    expect(calls[0].params).to.containDeep({
      db: 'socios-backups',
      startKey: 'a',
      endKey: 'z',
      limit: 10,
      includeDocs: false,
    });
  });

  it('fails the backup operations when Cloudant is not configured', async () => {
    const client = new CloudantClient(undefined);
    expect(client.configured).to.be.false();
    await expect(client.databaseInformation('db')).to.be.rejectedWith(
      /not configured/,
    );
    await expect(client.bulkWrite('db', [])).to.be.rejectedWith(
      /not configured/,
    );
  });
});
