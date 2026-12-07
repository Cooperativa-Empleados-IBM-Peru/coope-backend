import {Entity, model, property} from '@loopback/repository';
import {db2config} from '../datasources/env';

@model({
  settings: {
    idInjection: false,
    db2: {schema: db2config.schema, table: 'TIPODOCID'},
  },
})
export class Tipodocid extends Entity {
  @property({
    type: 'string',
    required: true,
    length: 1,
    // precision: ,
    scale: 0,
    id: 1,
    db2: {
      columnName: 'TIPODOCID',
      dataType: 'CHARACTER',
      dataLength: 1,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  tipodocid: string;

  @property({
    type: 'string',
    required: true,
    length: 20,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'DOCID',
      dataType: 'VARCHAR',
      dataLength: 20,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  docid: string;

  constructor(data?: Partial<Tipodocid>) {
    super(data);
  }
}

export interface TipodocidRelations {
  // describe navigational properties here
}

export type TipodocidWithRelations = Tipodocid & TipodocidRelations;
