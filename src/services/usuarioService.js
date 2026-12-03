import { Usuario } from '../models/Usuario.js';
import { NotFoundError } from '../utils/errors.js';
import { parsePositiveId, validateUsuarioInput } from '../utils/validators.js';

export class UsuarioService {
  #usuarioRepository;
  #telefonoRepository;
  #perfilSocialRepository;

  constructor({ usuarioRepository, telefonoRepository, perfilSocialRepository }) {
    this.#usuarioRepository = usuarioRepository;
    this.#telefonoRepository = telefonoRepository;
    this.#perfilSocialRepository = perfilSocialRepository;
  }

  async listar() {
    const usuarios = await this.#usuarioRepository.findAllActive();
    return usuarios.map((u) => u.toJSON());
  }

  async listarCompletos() {
    const [usuarios, telefonos, perfiles] = await Promise.all([
      this.#usuarioRepository.findAllActive(),
      this.#telefonoRepository.findAll(),
      this.#perfilSocialRepository.findAll()
    ]);

    const telefonosPorUsuario = new Map();
    for (const tel of telefonos) {
      const json = tel.toJSON();
      if (!telefonosPorUsuario.has(json.usuarioId)) {
        telefonosPorUsuario.set(json.usuarioId, []);
      }
      telefonosPorUsuario.get(json.usuarioId).push(json);
    }

    const perfilesPorUsuario = new Map();
    for (const perf of perfiles) {
      const json = perf.toJSON();
      if (!perfilesPorUsuario.has(json.usuarioId)) {
        perfilesPorUsuario.set(json.usuarioId, []);
      }
      perfilesPorUsuario.get(json.usuarioId).push(json);
    }

    return usuarios.map((u) => {
      const base = u.toJSON();
      return {
        ...base,
        telefonos: telefonosPorUsuario.get(base.id) || [],
        perfilesSociales: perfilesPorUsuario.get(base.id) || []
      };
    });
  }

  async obtenerPorId(rawId) {
    const id = parsePositiveId(rawId, 'id');
    const usuario = await this.#usuarioRepository.findByIdActive(id);
    if (!usuario) {
      throw new NotFoundError('Persona no encontrada');
    }

    const [telefonos, perfiles] = await Promise.all([
      this.#telefonoRepository.findByUsuarioId(id),
      this.#perfilSocialRepository.findByUsuarioId(id)
    ]);

    return new Usuario({
      ...usuario.toJSON(),
      telefonos: telefonos.map((t) => t.toJSON()),
      perfilesSociales: perfiles.map((p) => p.toJSON())
    }).toJSON();
  }

  async crear(body) {
    const datos = validateUsuarioInput(body);
    const creado = await this.#usuarioRepository.create(datos);
    return creado.toJSON();
  }

  async actualizar(rawId, body) {
    const id = parsePositiveId(rawId, 'id');
    const datos = validateUsuarioInput(body);
    const actualizado = await this.#usuarioRepository.update(id, datos);
    if (!actualizado) {
      throw new NotFoundError('Persona no encontrada');
    }
    return actualizado.toJSON();
  }

  async eliminar(rawId) {
    const id = parsePositiveId(rawId, 'id');
    const eliminado = await this.#usuarioRepository.softDelete(id);
    if (!eliminado) {
      throw new NotFoundError('Persona no encontrada');
    }
    return { mensaje: 'Persona desactivada correctamente (borrado lógico)', id };
  }
}
