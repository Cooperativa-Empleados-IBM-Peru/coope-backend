import {DefaultCrudRepository} from '@loopback/repository';
import {Nacionalidad, NacionalidadRelations} from '../models';
import {Db2CoopeDataSource} from '../datasources';
import {inject} from '@loopback/core';

export class NacionalidadRepository extends DefaultCrudRepository<
  Nacionalidad,
  typeof Nacionalidad.prototype.nacionalidadid,
  NacionalidadRelations
> {
  constructor(@inject('datasources.db2coope') dataSource: Db2CoopeDataSource) {
    super(Nacionalidad, dataSource);
  }
}
