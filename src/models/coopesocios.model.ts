import {Entity, model, property} from '@loopback/repository';
import {db2config} from '../datasources/env';

@model({
  settings: {
    idInjection: false,
    db2: {schema: db2config.schema, table: 'COOPESOCIOS'},
  },
})
export class Coopesocios extends Entity {
  @property({
    type: 'boolean',
    length: 1,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'ACTIVO',
      dataType: 'BOOLEAN',
      dataLength: 1,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  activo?: boolean;

  @property({
    type: 'string',
    required: true,
    length: 15,
    // precision: ,
    scale: 0,
    // id: 1,
    db2: {
      columnName: 'CODEMPLEADO',
      dataType: 'CHARACTER',
      dataLength: 15,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  codempleado: string;

  @property({
    type: 'string',
    required: true,
    length: 5,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'CODPAIS',
      dataType: 'CHARACTER',
      dataLength: 5,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  codpais: string;

  @property({
    type: 'string',
    length: 10,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'COMPANY',
      dataType: 'CHARACTER',
      dataLength: 10,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  company?: string;

  @property({
    type: 'string',
    required: true,
    length: 70,
    // precision: ,
    scale: 0,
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

  @property({
    type: 'string',
    length: 70,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'EMAILEMPLEADO2',
      dataType: 'CHARACTER',
      dataLength: 70,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  emailempleado2?: string;

  @property({
    type: 'date',
    length: 13,
    // precision: ,
    scale: 12,
    db2: {
      columnName: 'FECMODIFICACION',
      dataType: 'TIMESTAMP',
      dataLength: 13,
      dataPrecision: undefined,
      dataScale: 12,
      nullable: 'Y',
    },
  })
  fecmodificacion?: string;

  @property({
    type: 'boolean',
    length: 1,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'INBLUEPAGES',
      dataType: 'BOOLEAN',
      dataLength: 1,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  inbluepages?: boolean;

  @property({
    type: 'boolean',
    length: 1,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'ISADMIN',
      dataType: 'BOOLEAN',
      dataLength: 1,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  isadmin?: boolean;

  @property({
    type: 'string',
    required: true,
    length: 70,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'NOMBREEMPLEADO',
      dataType: 'CHARACTER',
      dataLength: 70,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  nombreempleado: string;

  // Socio-personal fields (migration V11, nullable)
  @property({
    type: 'string',
    length: 1,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'TIPODOCID',
      dataType: 'CHARACTER',
      dataLength: 1,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  tipodocid?: string;

  @property({
    type: 'string',
    length: 11,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'DOCIDNRO',
      dataType: 'VARCHAR',
      dataLength: 11,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  docidnro?: string;

  @property({
    type: 'string',
    length: 20,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'APELLIDOPAT',
      dataType: 'VARCHAR',
      dataLength: 20,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  apellidopat?: string;

  @property({
    type: 'string',
    length: 20,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'APELLIDOMAT',
      dataType: 'VARCHAR',
      dataLength: 20,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  apellidomat?: string;

  @property({
    type: 'string',
    length: 30,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'NOMBRES',
      dataType: 'VARCHAR',
      dataLength: 30,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  nombres?: string;

  @property({
    type: 'string',
    length: 80,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'DIRECCION',
      dataType: 'VARCHAR',
      dataLength: 80,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  direccion?: string;

  @property({
    type: 'string',
    length: 40,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'DISTRITO',
      dataType: 'VARCHAR',
      dataLength: 40,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  distrito?: string;

  @property({
    type: 'string',
    length: 40,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'PROVINCIA',
      dataType: 'VARCHAR',
      dataLength: 40,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  provincia?: string;

  @property({
    type: 'string',
    length: 40,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'DEPARTAMENTO',
      dataType: 'VARCHAR',
      dataLength: 40,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  departamento?: string;

  @property({
    type: 'string',
    length: 60,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'UBICACION',
      dataType: 'VARCHAR',
      dataLength: 60,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  ubicacion?: string;

  @property({
    type: 'string',
    length: 9,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'CELULAR',
      dataType: 'VARCHAR',
      dataLength: 9,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  celular?: string;

  @property({
    type: 'string',
    length: 1,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'NACIONALIDAD',
      dataType: 'CHARACTER',
      dataLength: 1,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  nacionalidad?: string;

  @property({
    type: 'string',
    length: 6,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'CIUDAD',
      dataType: 'VARCHAR',
      dataLength: 6,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  ciudad?: string;

  @property({
    type: 'string',
    length: 40,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'NOMBRECONYUGE',
      dataType: 'VARCHAR',
      dataLength: 40,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  nombreconyuge?: string;

  @property({
    type: 'string',
    length: 8,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'DNICONYUGE',
      dataType: 'VARCHAR',
      dataLength: 8,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  dniconyuge?: string;

  @property({
    type: 'string',
    length: 1,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'ESTADOCIVIL',
      dataType: 'CHARACTER',
      dataLength: 1,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  estadocivil?: string;

  @property({
    type: 'number',
    length: 4,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'CARGAFAMILIAR',
      dataType: 'INTEGER',
      dataLength: 4,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  cargafamiliar?: number;

  @property({
    type: 'string',
    length: 20,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'PROFESION',
      dataType: 'VARCHAR',
      dataLength: 20,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  profesion?: string;

  @property({
    type: 'number',
    length: 4,
    // precision: ,
    scale: 0,
    db2: {
      columnName: 'NHIJOS',
      dataType: 'INTEGER',
      dataLength: 4,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'Y',
    },
  })
  nhijos?: number;

  @property({
    type: 'string',
    //hidden: true,
    required: true,
    length: 40,
    // precision: ,
    scale: 0,
    id: 1,
    db2: {
      columnName: 'UUID',
      dataType: 'CHARACTER',
      dataLength: 40,
      dataPrecision: undefined,
      dataScale: 0,
      nullable: 'N',
    },
  })
  uuid: string;

  // Define well-known properties here

  // Indexer property to allow additional data
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [prop: string]: any;

  constructor(data?: Partial<Coopesocios>) {
    super(data);
  }
}

export interface CoopesociosRelations {
  // describe navigational properties here
}

export type CoopesociosWithRelations = Coopesocios & CoopesociosRelations;
