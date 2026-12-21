import {
  Count,
  CountSchema,
  Filter,
  FilterExcludingWhere,
  Where,
  repository,
} from '@loopback/repository';
import {get, getModelSchemaRef, param, response} from '@loopback/rest';
import {Vwsocioskyndryl} from '../models';
import {VwsocioskyndrylRepository} from '../repositories';

/** Read-only controller: Vwsocioskyndryl is a DB2 view. */
export class VwsocioskyndrylController {
  constructor(
    @repository(VwsocioskyndrylRepository)
    public vwsocioskyndrylRepository: VwsocioskyndrylRepository,
  ) {}

  @get('/vwsocioskyndryl/count')
  @response(200, {
    description: 'Vwsocioskyndryl model count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(
    @param.where(Vwsocioskyndryl) where?: Where<Vwsocioskyndryl>,
  ): Promise<Count> {
    return this.vwsocioskyndrylRepository.count(where);
  }

  @get('/vwsocioskyndryl')
  @response(200, {
    description: 'Array of Vwsocioskyndryl model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(Vwsocioskyndryl, {includeRelations: true}),
        },
      },
    },
  })
  async find(
    @param.filter(Vwsocioskyndryl) filter?: Filter<Vwsocioskyndryl>,
  ): Promise<Vwsocioskyndryl[]> {
    return this.vwsocioskyndrylRepository.find(filter);
  }

  @get('/vwsocioskyndryl/{id}')
  @response(200, {
    description: 'Vwsocioskyndryl model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Vwsocioskyndryl, {includeRelations: true}),
      },
    },
  })
  async findById(
    @param.path.string('id') id: string,
    @param.filter(Vwsocioskyndryl, {exclude: 'where'})
    filter?: FilterExcludingWhere<Vwsocioskyndryl>,
  ): Promise<Vwsocioskyndryl> {
    return this.vwsocioskyndrylRepository.findById(id, filter);
  }
}
