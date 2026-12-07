import {Entity, model, property} from '@loopback/repository';
import {db2config} from '../datasources/env';

@model({
  settings: {
    idInjection: false,
    db2: {schema: db2config.schema, table: 'ESTADOCIVIL'},
  },
})
export class Estadocivil extends Entity {
  @property({
    type: 'string',
    required: true,
    length: 1,
    // precision: ,
    scale: 0,
    id: 1,
    db2: {
      columnName: 'ESTADOCIVILID',
      dataType: 'CHARACTER',
      dataLength: 1,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  estadocivilid: string;

  @property({
    type: 'string',
    required: true,
    length: 20,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'ESTADOCIVIL',
      dataType: 'VARCHAR',
      dataLength: 20,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  estadocivil: string;

  constructor(data?: Partial<Estadocivil>) {
    super(data);
  }
}

export interface EstadocivilRelations {
  // describe navigational properties here
}

export type EstadocivilWithRelations = Estadocivil & EstadocivilRelations;
