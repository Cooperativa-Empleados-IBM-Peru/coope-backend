import {
  Count,
  CountSchema,
  Filter,
  FilterExcludingWhere,
  Where,
  repository,
} from '@loopback/repository';
import {get, getModelSchemaRef, param, response} from '@loopback/rest';
import {Vwsociosibm} from '../models';
import {VwsociosibmRepository} from '../repositories';

/** Read-only controller: Vwsociosibm is a DB2 view. */
export class VwsociosibmController {
  constructor(
    @repository(VwsociosibmRepository)
    public vwsociosibmRepository: VwsociosibmRepository,
  ) {}

  @get('/vwsociosibm/count')
  @response(200, {
    description: 'Vwsociosibm model count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(
    @param.where(Vwsociosibm) where?: Where<Vwsociosibm>,
  ): Promise<Count> {
    return this.vwsociosibmRepository.count(where);
  }

  @get('/vwsociosibm')
  @response(200, {
    description: 'Array of Vwsociosibm model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(Vwsociosibm, {includeRelations: true}),
        },
      },
    },
  })
  async find(
    @param.filter(Vwsociosibm) filter?: Filter<Vwsociosibm>,
  ): Promise<Vwsociosibm[]> {
    return this.vwsociosibmRepository.find(filter);
  }

  @get('/vwsociosibm/{id}')
  @response(200, {
    description: 'Vwsociosibm model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Vwsociosibm, {includeRelations: true}),
      },
    },
  })
  async findById(
    @param.path.string('id') id: string,
    @param.filter(Vwsociosibm, {exclude: 'where'})
    filter?: FilterExcludingWhere<Vwsociosibm>,
  ): Promise<Vwsociosibm> {
    return this.vwsociosibmRepository.findById(id, filter);
  }
}
