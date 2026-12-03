import { NotFoundError, ValidationError } from '../utils/errors.js';
import { parsePositiveId, validateTelefonoInput } from '../utils/validators.js';

export class TelefonoService {
  #telefonoRepository;
  #usuarioRepository;

  constructor({ telefonoRepository, usuarioRepository }) {
    this.#telefonoRepository = telefonoRepository;
    this.#usuarioRepository = usuarioRepository;
  }

  async listar() {
    const telefonos = await this.#telefonoRepository.findAll();
    return telefonos.map((t) => t.toJSON());
  }

  async listarPorUsuario(rawUsuarioId) {
    const usuarioId = parsePositiveId(rawUsuarioId, 'usuarioId');
    const usuario = await this.#usuarioRepository.findByIdActive(usuarioId);
    if (!usuario) {
      throw new NotFoundError('Persona no encontrada');
    }
    const telefonos = await this.#telefonoRepository.findByUsuarioId(usuarioId);
    return telefonos.map((t) => t.toJSON());
  }

  async crear(body) {
    const datos = validateTelefonoInput(body, { requireUsuarioId: true });
    const usuario = await this.#usuarioRepository.findByIdActive(datos.usuarioId);
    if (!usuario) {
      throw new ValidationError('La persona referenciada no existe o está inactiva', [
        { campo: 'usuarioId', mensaje: 'No existe una persona activa con ese id' }
      ]);
    }
    const creado = await this.#telefonoRepository.create(datos);
    return creado.toJSON();
  }

  async actualizar(rawId, body) {
    const id = parsePositiveId(rawId, 'id');
    const existente = await this.#telefonoRepository.findById(id);
    if (!existente) {
      throw new NotFoundError('Teléfono no encontrado');
    }

    const datos = validateTelefonoInput(body, { requireUsuarioId: false });
    const actualizado = await this.#telefonoRepository.update(id, datos);
    return actualizado.toJSON();
  }

  async eliminar(rawId) {
    const id = parsePositiveId(rawId, 'id');
    const eliminado = await this.#telefonoRepository.delete(id);
    if (!eliminado) {
      throw new NotFoundError('Teléfono no encontrado');
    }
    return { mensaje: 'Teléfono eliminado correctamente', id };
  }
}
