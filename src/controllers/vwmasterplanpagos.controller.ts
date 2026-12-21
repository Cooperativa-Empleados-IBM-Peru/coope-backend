import {Filter, FilterExcludingWhere, repository} from '@loopback/repository';
import {get, getModelSchemaRef, param, response} from '@loopback/rest';
import {Vwmasterplanpagos} from '../models';
import {VwmasterplanpagosRepository} from '../repositories';

/** Read-only controller: Vwmasterplanpagos is a DB2 view. */
export class VwmasterplanpagosController {
  constructor(
    @repository(VwmasterplanpagosRepository)
    public vwmasterplanpagosRepository: VwmasterplanpagosRepository,
  ) {}

  @get('/vwmasterplanpagos')
  @response(200, {
    description: 'Array of Vwmasterplanpagos model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(Vwmasterplanpagos, {includeRelations: true}),
        },
      },
    },
  })
  async find(
    @param.filter(Vwmasterplanpagos) filter?: Filter<Vwmasterplanpagos>,
  ): Promise<Vwmasterplanpagos[]> {
    return this.vwmasterplanpagosRepository.find(filter);
  }

  @get('/vwmasterplanpagos/{id}')
  @response(200, {
    description: 'Vwmasterplanpagos model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Vwmasterplanpagos, {includeRelations: true}),
      },
    },
  })
  async findById(
    @param.path.string('id') id: string,
    @param.filter(Vwmasterplanpagos, {exclude: 'where'})
    filter?: FilterExcludingWhere<Vwmasterplanpagos>,
  ): Promise<Vwmasterplanpagos> {
    return this.vwmasterplanpagosRepository.findById(id, filter);
  }
}
