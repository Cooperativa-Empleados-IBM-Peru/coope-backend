import {
  Count,
  CountSchema,
  Filter,
  FilterExcludingWhere,
  Where,
  repository,
} from '@loopback/repository';
import {get, getModelSchemaRef, param, response} from '@loopback/rest';
import {Vwsociosexempleados} from '../models';
import {VwsociosexempleadosRepository} from '../repositories';

/** Read-only controller: Vwsociosexempleados is a DB2 view. */
export class VwsociosexempleadosController {
  constructor(
    @repository(VwsociosexempleadosRepository)
    public vwsociosexempleadosRepository: VwsociosexempleadosRepository,
  ) {}

  @get('/vwsociosexempleados/count')
  @response(200, {
    description: 'Vwsociosexempleados model count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(
    @param.where(Vwsociosexempleados) where?: Where<Vwsociosexempleados>,
  ): Promise<Count> {
    return this.vwsociosexempleadosRepository.count(where);
  }

  @get('/vwsociosexempleados')
  @response(200, {
    description: 'Array of Vwsociosexempleados model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(Vwsociosexempleados, {
            includeRelations: true,
          }),
        },
      },
    },
  })
  async find(
    @param.filter(Vwsociosexempleados) filter?: Filter<Vwsociosexempleados>,
  ): Promise<Vwsociosexempleados[]> {
    return this.vwsociosexempleadosRepository.find(filter);
  }

  @get('/vwsociosexempleados/{id}')
  @response(200, {
    description: 'Vwsociosexempleados model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Vwsociosexempleados, {
          includeRelations: true,
        }),
      },
    },
  })
  async findById(
    @param.path.string('id') id: string,
    @param.filter(Vwsociosexempleados, {exclude: 'where'})
    filter?: FilterExcludingWhere<Vwsociosexempleados>,
  ): Promise<Vwsociosexempleados> {
    return this.vwsociosexempleadosRepository.findById(id, filter);
  }
}
