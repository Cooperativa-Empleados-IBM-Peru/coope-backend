import {Filter, repository} from '@loopback/repository';
import {get, getModelSchemaRef, param} from '@loopback/rest';
import {Estadocivil} from '../models';
import {EstadocivilRepository} from '../repositories';

// Read-only catalog used by the socio edit form
export class EstadocivilController {
  constructor(
    @repository(EstadocivilRepository)
    public estadocivilRepository: EstadocivilRepository,
  ) {}

  @get('/estadocivil', {
    responses: {
      '200': {
        description: 'Array of Estadocivil model instances',
        content: {
          'application/json': {
            schema: {
              type: 'array',
              items: getModelSchemaRef(Estadocivil, {includeRelations: true}),
            },
          },
        },
      },
    },
  })
  async find(
    @param.filter(Estadocivil) filter?: Filter<Estadocivil>,
  ): Promise<Estadocivil[]> {
    return this.estadocivilRepository.find(filter);
  }
}
