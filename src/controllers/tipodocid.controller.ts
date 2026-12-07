import {Filter, repository} from '@loopback/repository';
import {get, getModelSchemaRef, param} from '@loopback/rest';
import {Tipodocid} from '../models';
import {TipodocidRepository} from '../repositories';

// Read-only catalog used by the socio edit form
export class TipodocidController {
  constructor(
    @repository(TipodocidRepository)
    public tipodocidRepository: TipodocidRepository,
  ) {}

  @get('/tipodocid', {
    responses: {
      '200': {
        description: 'Array of Tipodocid model instances',
        content: {
          'application/json': {
            schema: {
              type: 'array',
              items: getModelSchemaRef(Tipodocid, {includeRelations: true}),
            },
          },
        },
      },
    },
  })
  async find(
    @param.filter(Tipodocid) filter?: Filter<Tipodocid>,
  ): Promise<Tipodocid[]> {
    return this.tipodocidRepository.find(filter);
  }
}
