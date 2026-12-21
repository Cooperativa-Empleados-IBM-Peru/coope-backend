import {expect} from '@loopback/testlab';
import {CloudantController} from '../../controllers/cloudant.controller';
import {
  CloudantApi,
  CloudantClient,
  createCloudantApi,
} from '../../services/cloudant.service';

interface Call {
  op: string;
  params: Record<string, unknown>;
}

class FakeError extends Error {
  constructor(readonly status: number) {
    super('upstream failure with secret db host');
  }
}

function givenController(failWith?: number) {
  const calls: Call[] = [];
  const op = (name: string) => async (params: Record<string, unknown>) => {
    calls.push({op: name, params});
    if (failWith) throw new FakeError(failWith);
    return {result: {ok: true}};
  };
  const api = {
    postAllDocs: op('postAllDocs'),
    postFind: op('postFind'),
    getDocument: op('getDocument'),
    postDocument: op('postDocument'),
    putDocument: op('putDocument'),
    deleteDocument: op('deleteDocument'),
  } as unknown as CloudantApi;
  return {calls, controller: new CloudantController(new CloudantClient(api))};
}

describe('CloudantController', () => {
  it('lists documents through the SDK with a timeout signal', async () => {
    const {calls, controller} = givenController();
    const result = await controller.allDocs('servicios', true);
    expect(result).to.eql({ok: true});
    expect(calls).to.have.length(1);
    expect(calls[0].op).to.equal('postAllDocs');
    expect(calls[0].params.db).to.equal('servicios');
    expect(calls[0].params.includeDocs).to.equal(true);
    expect(calls[0].params.signal).to.be.instanceOf(AbortSignal);
  });

  it('rejects databases that are not on the allow list', async () => {
    const {calls, controller} = givenController();
    await expect(controller.allDocs('_users', false)).to.be.rejectedWith(
      /Not found/,
    );
    await expect(
      controller.find('_replicator', {selector: {}}),
    ).to.be.rejectedWith(/Not found/);
    expect(calls).to.have.length(0);
  });

  it('rejects design/local ids and path traversal', async () => {
    const {calls, controller} = givenController();
    await expect(
      controller.findById('servicios', '_design/x'),
    ).to.be.rejected();
    await expect(
      controller.findById('servicios', '../_users'),
    ).to.be.rejected();
    await expect(
      controller.replace('servicios', '_local', {}),
    ).to.be.rejected();
    expect(calls).to.have.length(0);
  });

  it('passes document ids to the SDK untouched (it encodes them)', async () => {
    const {calls, controller} = givenController();
    await controller.findById('proveedores', 'a b?c');
    expect(calls[0].op).to.equal('getDocument');
    expect(calls[0].params.docId).to.equal('a b?c');
  });

  it('maps Mango queries to SDK parameters', async () => {
    const {calls, controller} = givenController();
    await controller.find('proveedores', {
      fields: ['_id', 'nombre'],
      selector: {categoria: {['$eq']: 'x'}},
      ['use_index']: 'idx',
    });
    expect(calls[0].op).to.equal('postFind');
    expect(calls[0].params.selector).to.eql({categoria: {['$eq']: 'x'}});
    expect(calls[0].params.fields).to.eql(['_id', 'nombre']);
    expect(calls[0].params.useIndex).to.eql(['idx']);
  });

  it('rejects unknown or missing _find parameters', async () => {
    const {calls, controller} = givenController();
    await expect(
      controller.find('proveedores', {selector: {}, ['bogus']: 1}),
    ).to.be.rejectedWith(/Unsupported _find parameter/);
    await expect(controller.find('proveedores', {})).to.be.rejectedWith(
      /selector/,
    );
    expect(calls).to.have.length(0);
  });

  it('creates and replaces documents', async () => {
    const {calls, controller} = givenController();
    await controller.create('categorias', {nombre: 'n'});
    await controller.replace('categorias', 'doc1', {nombre: 'm', _rev: '1-a'});
    expect(calls[0].op).to.equal('postDocument');
    expect(calls[0].params.document).to.eql({nombre: 'n'});
    expect(calls[1].op).to.equal('putDocument');
    expect(calls[1].params.docId).to.equal('doc1');
  });

  it('requires a valid rev to delete', async () => {
    const {calls, controller} = givenController();
    await expect(
      controller.remove('servicios', 'doc1', 'x'),
    ).to.be.rejectedWith(/Invalid rev/);
    await controller.remove(
      'servicios',
      'doc1',
      '3-0123456789abcdef0123456789abcdef',
    );
    expect(calls).to.have.length(1);
    expect(calls[0].op).to.equal('deleteDocument');
    expect(calls[0].params.rev).to.equal('3-0123456789abcdef0123456789abcdef');
  });

  it('maps upstream failures without leaking details', async () => {
    const {controller} = givenController(500);
    await expect(controller.allDocs('servicios', false)).to.be.rejectedWith(
      /Bad gateway/,
    );
  });

  it('forwards upstream 4xx statuses with a generic message', async () => {
    const {controller} = givenController(409);
    const err = await controller.replace('servicios', 'doc1', {}).then(
      () => undefined,
      e => e,
    );
    expect(err.statusCode).to.equal(409);
    expect(err.message).to.equal('Cloudant request failed');
  });

  it('is unavailable when not configured', async () => {
    const controller = new CloudantController(
      new CloudantClient(createCloudantApi({})),
    );
    await expect(controller.allDocs('servicios', false)).to.be.rejectedWith(
      /Service unavailable/,
    );
  });

  it('requires an https URL and credentials', () => {
    expect(
      createCloudantApi({url: 'http://x.example.com', apikey: 'k'}),
    ).to.be.undefined();
    expect(createCloudantApi({url: 'https://x.example.com'})).to.be.undefined();
    expect(
      createCloudantApi({url: 'https://x.example.com', apikey: 'k'}),
    ).to.not.be.undefined();
    expect(
      createCloudantApi({
        url: 'https://x.example.com/',
        username: 'u',
        password: 'p',
      }),
    ).to.not.be.undefined();
  });
});
