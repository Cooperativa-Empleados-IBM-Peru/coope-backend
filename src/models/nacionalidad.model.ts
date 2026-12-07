import {Entity, model, property} from '@loopback/repository';
import {db2config} from '../datasources/env';

@model({
  settings: {
    idInjection: false,
    db2: {schema: db2config.schema, table: 'NACIONALIDAD'},
  },
})
export class Nacionalidad extends Entity {
  @property({
    type: 'string',
    required: true,
    length: 1,
    // precision: ,
    scale: 0,
    id: 1,
    db2: {
      columnName: 'NACIONALIDADID',
      dataType: 'CHARACTER',
      dataLength: 1,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  nacionalidadid: string;

  @property({
    type: 'string',
    required: true,
    length: 20,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'NACIONALIDAD',
      dataType: 'VARCHAR',
      dataLength: 20,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  nacionalidad: string;

  constructor(data?: Partial<Nacionalidad>) {
    super(data);
  }
}

export interface NacionalidadRelations {
  // describe navigational properties here
}

export type NacionalidadWithRelations = Nacionalidad & NacionalidadRelations;
