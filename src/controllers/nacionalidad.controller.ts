import {Filter, repository} from '@loopback/repository';
import {get, getModelSchemaRef, param} from '@loopback/rest';
import {Nacionalidad} from '../models';
import {NacionalidadRepository} from '../repositories';

// Read-only catalog used by the socio edit form
export class NacionalidadController {
  constructor(
    @repository(NacionalidadRepository)
    public nacionalidadRepository: NacionalidadRepository,
  ) {}

  @get('/nacionalidad', {
    responses: {
      '200': {
        description: 'Array of Nacionalidad model instances',
        content: {
          'application/json': {
            schema: {
              type: 'array',
              items: getModelSchemaRef(Nacionalidad, {includeRelations: true}),
            },
          },
        },
      },
    },
  })
  async find(
    @param.filter(Nacionalidad) filter?: Filter<Nacionalidad>,
  ): Promise<Nacionalidad[]> {
    return this.nacionalidadRepository.find(filter);
  }
}
