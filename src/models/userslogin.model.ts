import {Entity, model, property} from '@loopback/repository';
import {db2config} from '../datasources/env';

/**
 * USERSLOGIN table (coope-flyway V5__Users_Login.sql): one row per login.
 * The primary key is (EMAILEMPLEADO, FECLOGIN).
 */
@model({
  settings: {
    idInjection: false,
    db2: {schema: db2config.schema, table: 'USERSLOGIN'},
  },
})
export class Userslogin extends Entity {
  @property({
    type: 'string',
    required: true,
    length: 70,
    id: 1,
    db2: {
      columnName: 'EMAILEMPLEADO',
      dataType: 'CHARACTER',
      dataLength: 70,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  emailempleado: string;

  // Kept as a string: TIMESTAMP(12) has 12 fractional digits, a JS Date only
  // keeps milliseconds. Not required: on insert DB2 sets DEFAULT CURRENT_TIMESTAMP.
  @property({
    type: 'string',
    id: 2,
    db2: {
      columnName: 'FECLOGIN',
      dataType: 'TIMESTAMP',
      dataLength: 13,
      dataPrecision: undefined,
      dataScale: 12,
      nullable: 'N',
    },
  })
  feclogin?: string;

  constructor(data?: Partial<Userslogin>) {
    super(data);
  }
}

export interface UsersloginRelations {
  // describe navigational properties here
}

export type UsersloginWithRelations = Userslogin & UsersloginRelations;
