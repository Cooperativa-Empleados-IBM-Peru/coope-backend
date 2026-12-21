import {FilterExcludingWhere, repository} from '@loopback/repository';
import {get, getModelSchemaRef, param, response} from '@loopback/rest';
import {Vwsociosdetalle} from '../models';
import {VwsociosdetalleRepository} from '../repositories';

/** Read-only controller: Vwsociosdetalle is a DB2 view. */
export class VwsociosdetalleController {
  constructor(
    @repository(VwsociosdetalleRepository)
    public vwsociosdetalleRepository: VwsociosdetalleRepository,
  ) {}

  @get('/vwsociosdetalles/{id}')
  @response(200, {
    description: 'Vwsociosdetalle model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Vwsociosdetalle, {includeRelations: true}),
      },
    },
  })
  async findById(
    @param.path.string('id') id: string,
    @param.filter(Vwsociosdetalle, {exclude: 'where'})
    filter?: FilterExcludingWhere<Vwsociosdetalle>,
  ): Promise<Vwsociosdetalle> {
    return this.vwsociosdetalleRepository.findById(id, filter);
  }
}
