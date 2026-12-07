import {DefaultCrudRepository} from '@loopback/repository';
import {Company, CompanyRelations} from '../models';
import {Db2CoopeDataSource} from '../datasources';
import {inject} from '@loopback/core';

export class CompanyRepository extends DefaultCrudRepository<
  Company,
  typeof Company.prototype.company,
  CompanyRelations
> {
  constructor(@inject('datasources.db2coope') dataSource: Db2CoopeDataSource) {
    super(Company, dataSource);
  }
}
