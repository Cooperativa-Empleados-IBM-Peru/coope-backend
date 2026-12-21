import {Filter, repository} from '@loopback/repository';
import {get, getModelSchemaRef, param, response} from '@loopback/rest';
import {Vwsociosinactivos} from '../models';
import {VwsociosinactivosRepository} from '../repositories';

/** Read-only controller: Vwsociosinactivos is a DB2 view. */
export class VwsociosinactivosController {
  constructor(
    @repository(VwsociosinactivosRepository)
    public vwsociosinactivosRepository: VwsociosinactivosRepository,
  ) {}

  @get('/vwsociosinactivos')
  @response(200, {
    description: 'Array of Vwsociosinactivos model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(Vwsociosinactivos, {includeRelations: true}),
        },
      },
    },
  })
  async find(
    @param.filter(Vwsociosinactivos) filter?: Filter<Vwsociosinactivos>,
  ): Promise<Vwsociosinactivos[]> {
    return this.vwsociosinactivosRepository.find(filter);
  }
}
