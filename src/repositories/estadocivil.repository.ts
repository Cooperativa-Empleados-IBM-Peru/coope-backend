import {DefaultCrudRepository} from '@loopback/repository';
import {Estadocivil, EstadocivilRelations} from '../models';
import {Db2CoopeDataSource} from '../datasources';
import {inject} from '@loopback/core';

export class EstadocivilRepository extends DefaultCrudRepository<
  Estadocivil,
  typeof Estadocivil.prototype.estadocivilid,
  EstadocivilRelations
> {
  constructor(@inject('datasources.db2coope') dataSource: Db2CoopeDataSource) {
    super(Estadocivil, dataSource);
  }
}
