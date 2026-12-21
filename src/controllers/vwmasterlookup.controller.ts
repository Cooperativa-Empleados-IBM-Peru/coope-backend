import {FilterExcludingWhere, repository} from '@loopback/repository';
import {get, getModelSchemaRef, param, response} from '@loopback/rest';
import {Vwmasterlookup} from '../models';
import {VwmasterlookupRepository} from '../repositories';

/** Read-only controller: Vwmasterlookup is a DB2 view. */
export class VwmasterlookupController {
  constructor(
    @repository(VwmasterlookupRepository)
    public vwmasterlookupRepository: VwmasterlookupRepository,
  ) {}

  @get('/vwmasterlookups/{id}')
  @response(200, {
    description: 'Vwmasterlookup model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Vwmasterlookup, {includeRelations: true}),
      },
    },
  })
  async findById(
    @param.path.string('id') id: string,
    @param.filter(Vwmasterlookup, {exclude: 'where'})
    filter?: FilterExcludingWhere<Vwmasterlookup>,
  ): Promise<Vwmasterlookup> {
    return this.vwmasterlookupRepository.findById(id, filter);
  }
}
