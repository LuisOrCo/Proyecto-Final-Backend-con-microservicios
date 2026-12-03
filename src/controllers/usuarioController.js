export class UsuarioController {
  #usuarioService;

  constructor(usuarioService) {
    this.#usuarioService = usuarioService;
  }

  listar = async (_req, res, next) => {
    try {
      const usuarios = await this.#usuarioService.listar();
      res.status(200).json({ usuarios });
    } catch (error) {
      next(error);
    }
  };

  listarCompletos = async (_req, res, next) => {
    try {
      const usuarios = await this.#usuarioService.listarCompletos();
      res.status(200).json({ usuarios });
    } catch (error) {
      next(error);
    }
  };

  obtenerPorId = async (req, res, next) => {
    try {
      const usuario = await this.#usuarioService.obtenerPorId(req.params.id);
      res.status(200).json({ usuario });
    } catch (error) {
      next(error);
    }
  };

  crear = async (req, res, next) => {
    try {
      const usuario = await this.#usuarioService.crear(req.body);
      res.status(201).json({ usuario });
    } catch (error) {
      next(error);
    }
  };

  actualizar = async (req, res, next) => {
    try {
      const usuario = await this.#usuarioService.actualizar(req.params.id, req.body);
      res.status(200).json({ usuario });
    } catch (error) {
      next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      const resultado = await this.#usuarioService.eliminar(req.params.id);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };
}
