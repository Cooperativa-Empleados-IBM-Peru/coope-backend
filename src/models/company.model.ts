import {Entity, model, property} from '@loopback/repository';
import {db2config} from '../datasources/env';

@model({
  settings: {
    idInjection: false,
    db2: {schema: db2config.schema, table: 'COMPANY'},
  },
})
export class Company extends Entity {
  @property({
    type: 'string',
    required: true,
    length: 10,
    // precision: ,
    scale: 0,
    id: 1,
    db2: {
      columnName: 'COMPANY',
      dataType: 'VARCHAR',
      dataLength: 10,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  company: string;

  constructor(data?: Partial<Company>) {
    super(data);
  }
}

export interface CompanyRelations {
  // describe navigational properties here
}

export type CompanyWithRelations = Company & CompanyRelations;
