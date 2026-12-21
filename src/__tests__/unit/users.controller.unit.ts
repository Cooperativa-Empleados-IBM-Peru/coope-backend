import {expect} from '@loopback/testlab';
import {UsersController} from '../../controllers/users.controller';

function givenController(options: {
  socios?: Array<{uuid: string}>;
  admins?: unknown[];
  failInsert?: boolean;
}) {
  const created: unknown[] = [];
  const filters: unknown[] = [];
  const sociosRepo = {
    find: async (filter: unknown) => {
      filters.push(filter);
      return options.socios ?? [];
    },
  };
  const adminsRepo = {
    find: async (filter: unknown) => {
      filters.push(filter);
      return options.admins ?? [];
    },
  };
  const usersloginRepo = {
    create: async (data: unknown) => {
      created.push(data);
      if (options.failInsert) throw new Error('db down');
      return data;
    },
  };

  const controller = new UsersController(
    sociosRepo as unknown as ConstructorParameters<typeof UsersController>[0],
    adminsRepo as unknown as ConstructorParameters<typeof UsersController>[1],
    usersloginRepo as unknown as ConstructorParameters<
      typeof UsersController
    >[2],
  );
  return {controller, created, filters};
}

describe('UsersController', () => {
  it('returns uuid and isAdmin=true when the user is in VWCOOPEADMINS', async () => {
    const {controller} = givenController({
      socios: [{uuid: 'abc   '}],
      admins: [{emailempleado: 'a@b.com'}],
    });
    expect(await controller.login({email: 'a@b.com'})).to.eql({
      uuid: 'abc',
      isAdmin: true,
    });
  });

  it('returns isAdmin=false when the user is not in VWCOOPEADMINS', async () => {
    const {controller} = givenController({socios: [{uuid: 'abc'}], admins: []});
    expect(await controller.login({email: 'a@b.com'})).to.eql({
      uuid: 'abc',
      isAdmin: false,
    });
  });

  it('returns an empty uuid when the email matches 0 or several members', async () => {
    expect(
      (await givenController({socios: []}).controller.login({email: 'a@b.com'}))
        .uuid,
    ).to.equal('');
    const two = givenController({socios: [{uuid: '1'}, {uuid: '2'}]});
    expect((await two.controller.login({email: 'a@b.com'})).uuid).to.equal('');
  });

  it('registers the login in USERSLOGIN through the repository', async () => {
    const evil = "x'); DROP TABLE USERSLOGIN; --";
    const {controller, created, filters} = givenController({});
    await controller.login({email: evil});
    // Only the email is sent: DB2 sets FECLOGIN (DEFAULT CURRENT_TIMESTAMP)
    expect(created).to.eql([{emailempleado: evil}]);
    expect(JSON.stringify(filters[0])).to.containEql('emailempleado2');
  });

  it('does not fail the login when the audit insert fails', async () => {
    const {controller} = givenController({
      socios: [{uuid: 'abc'}],
      failInsert: true,
    });
    expect((await controller.login({email: 'a@b.com'})).uuid).to.equal('abc');
  });

  it('is-admin answers from VWCOOPEADMINS only', async () => {
    expect(
      await givenController({admins: [{}]}).controller.isAdmin({
        email: 'a@b.com',
      }),
    ).to.eql({isAdmin: true});
    expect(
      await givenController({admins: []}).controller.isAdmin({
        email: 'a@b.com',
      }),
    ).to.eql({isAdmin: false});
  });

  it('looks the Admin up by lower-cased e-mail in the one-column view', async () => {
    const {controller, filters} = givenController({admins: [{}]});
    await controller.isAdmin({email: ' Admin@IBM.com '});
    expect(filters[0]).to.eql({
      where: {emailempleado: 'admin@ibm.com'},
      limit: 1,
    });
  });

  it('rejects an empty email', async () => {
    await expect(
      givenController({}).controller.isAdmin({email: '  '}),
    ).to.be.rejectedWith(/email is required/);
  });
});
