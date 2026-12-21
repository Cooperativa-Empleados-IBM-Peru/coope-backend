import {FilterExcludingWhere, repository} from '@loopback/repository';
import {get, getModelSchemaRef, param, response} from '@loopback/rest';
import {Vwsociosactivos} from '../models';
import {VwsociosactivosRepository} from '../repositories';

/** Read-only controller: Vwsociosactivos is a DB2 view. */
export class VwsociosactivosController {
  constructor(
    @repository(VwsociosactivosRepository)
    public vwsociosactivosRepository: VwsociosactivosRepository,
  ) {}

  @get('/vwsociosactivos/{id}')
  @response(200, {
    description: 'Vwsociosactivos model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Vwsociosactivos, {includeRelations: true}),
      },
    },
  })
  async findById(
    @param.path.string('id') id: string,
    @param.filter(Vwsociosactivos, {exclude: 'where'})
    filter?: FilterExcludingWhere<Vwsociosactivos>,
  ): Promise<Vwsociosactivos> {
    return this.vwsociosactivosRepository.findById(id, filter);
  }
}
