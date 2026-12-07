import {DefaultCrudRepository} from '@loopback/repository';
import {Tipodocid, TipodocidRelations} from '../models';
import {Db2CoopeDataSource} from '../datasources';
import {inject} from '@loopback/core';

export class TipodocidRepository extends DefaultCrudRepository<
  Tipodocid,
  typeof Tipodocid.prototype.tipodocid,
  TipodocidRelations
> {
  constructor(@inject('datasources.db2coope') dataSource: Db2CoopeDataSource) {
    super(Tipodocid, dataSource);
  }
}
