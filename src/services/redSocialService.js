import { NotFoundError } from '../utils/errors.js';
import { parsePositiveId, validateRedSocialInput } from '../utils/validators.js';

export class RedSocialService {
  #redSocialRepository;

  constructor({ redSocialRepository }) {
    this.#redSocialRepository = redSocialRepository;
  }

  async listar() {
    const redes = await this.#redSocialRepository.findAll();
    return redes.map((r) => r.toJSON());
  }

  async crear(body) {
    const datos = validateRedSocialInput(body);
    const creada = await this.#redSocialRepository.create(datos);
    return creada.toJSON();
  }

  async actualizar(rawId, body) {
    const id = parsePositiveId(rawId, 'id');
    const datos = validateRedSocialInput(body);
    const actualizada = await this.#redSocialRepository.update(id, datos);
    if (!actualizada) {
      throw new NotFoundError('Red social no encontrada');
    }
    return actualizada.toJSON();
  }

  async eliminar(rawId) {
    const id = parsePositiveId(rawId, 'id');
    const eliminada = await this.#redSocialRepository.delete(id);
    if (!eliminada) {
      throw new NotFoundError('Red social no encontrada');
    }
    return { mensaje: 'Red social eliminada correctamente', id };
  }
}
