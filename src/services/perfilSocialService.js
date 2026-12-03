import { ConflictError, NotFoundError, ValidationError } from '../utils/errors.js';
import { parsePositiveId, validatePerfilSocialInput } from '../utils/validators.js';

export class PerfilSocialService {
  #perfilSocialRepository;
  #usuarioRepository;
  #redSocialRepository;

  constructor({ perfilSocialRepository, usuarioRepository, redSocialRepository }) {
    this.#perfilSocialRepository = perfilSocialRepository;
    this.#usuarioRepository = usuarioRepository;
    this.#redSocialRepository = redSocialRepository;
  }

  async listar() {
    const perfiles = await this.#perfilSocialRepository.findAll();
    return perfiles.map((p) => p.toJSON());
  }

  async listarPorUsuario(rawUsuarioId) {
    const usuarioId = parsePositiveId(rawUsuarioId, 'usuarioId');
    const usuario = await this.#usuarioRepository.findByIdActive(usuarioId);
    if (!usuario) {
      throw new NotFoundError('Persona no encontrada');
    }
    const perfiles = await this.#perfilSocialRepository.findByUsuarioId(usuarioId);
    return perfiles.map((p) => p.toJSON());
  }

  async crear(body) {
    const datos = validatePerfilSocialInput(body, { requireKeys: true });

    const [usuario, redSocial, existente] = await Promise.all([
      this.#usuarioRepository.findByIdActive(datos.usuarioId),
      this.#redSocialRepository.findById(datos.redSocialId),
      this.#perfilSocialRepository.findByKeys(datos.redSocialId, datos.usuarioId)
    ]);

    if (!usuario) {
      throw new ValidationError('La persona referenciada no existe o está inactiva', [
        { campo: 'usuarioId', mensaje: 'No existe una persona activa con ese id' }
      ]);
    }
    if (!redSocial) {
      throw new ValidationError('La red social referenciada no existe', [
        { campo: 'redSocialId', mensaje: 'No existe una red social con ese id' }
      ]);
    }
    if (existente) {
      throw new ConflictError('La persona ya tiene un perfil registrado en esta red social', [
        { campo: 'redSocialId', mensaje: 'Solo se permite un perfil por persona y red social' }
      ]);
    }

    const creado = await this.#perfilSocialRepository.create(datos);
    return creado.toJSON();
  }

  async actualizar(rawRedSocialId, rawUsuarioId, body) {
    const redSocialId = parsePositiveId(rawRedSocialId, 'redSocialId');
    const usuarioId = parsePositiveId(rawUsuarioId, 'usuarioId');
    const { urlPerfil } = validatePerfilSocialInput(body, { requireKeys: false });

    const actualizado = await this.#perfilSocialRepository.update(redSocialId, usuarioId, {
      urlPerfil
    });
    if (!actualizado) {
      throw new NotFoundError('Perfil social no encontrado');
    }
    return actualizado.toJSON();
  }

  async eliminar(rawRedSocialId, rawUsuarioId) {
    const redSocialId = parsePositiveId(rawRedSocialId, 'redSocialId');
    const usuarioId = parsePositiveId(rawUsuarioId, 'usuarioId');

    const eliminado = await this.#perfilSocialRepository.delete(redSocialId, usuarioId);
    if (!eliminado) {
      throw new NotFoundError('Perfil social no encontrado');
    }
    return {
      mensaje: 'Perfil social eliminado correctamente',
      redSocialId,
      usuarioId
    };
  }
}
