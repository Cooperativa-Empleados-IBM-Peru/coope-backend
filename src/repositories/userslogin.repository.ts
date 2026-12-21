import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {Db2CoopeDataSource} from '../datasources';
import {Userslogin, UsersloginRelations} from '../models';

export class UsersloginRepository extends DefaultCrudRepository<
  Userslogin,
  typeof Userslogin.prototype.emailempleado,
  UsersloginRelations
> {
  constructor(@inject('datasources.db2coope') dataSource: Db2CoopeDataSource) {
    super(Userslogin, dataSource);
  }
}
