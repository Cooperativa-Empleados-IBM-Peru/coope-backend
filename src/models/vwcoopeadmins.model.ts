import {Entity, model, property} from '@loopback/repository';
import {db2config} from '../datasources/env';

/**
 * One row per Admin e-mail (lower-cased). An Admin with both EMAILEMPLEADO
 * and EMAILEMPLEADO2 appears twice, once per address.
 */
@model({
  settings: {
    idInjection: false,
    db2: {schema: db2config.schema, table: 'VWCOOPEADMINS'},
  },
})
export class Vwcoopeadmins extends Entity {
  @property({
    type: 'string',
    required: true,
    length: 70,
    id: true,
    db2: {
      columnName: 'EMAILEMPLEADO',
      dataType: 'VARCHAR',
      dataLength: 70,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  emailempleado: string;

  // Define well-known properties here

  // Indexer property to allow additional data
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [prop: string]: any;

  constructor(data?: Partial<Vwcoopeadmins>) {
    super(data);
  }
}

export interface VwcoopeadminsRelations {
  // describe navigational properties here
}

export type VwcoopeadminsWithRelations = Vwcoopeadmins & VwcoopeadminsRelations;
