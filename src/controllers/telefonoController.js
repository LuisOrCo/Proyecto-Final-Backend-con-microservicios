export class TelefonoController {
  #telefonoService;

  constructor(telefonoService) {
    this.#telefonoService = telefonoService;
  }

  listar = async (_req, res, next) => {
    try {
      const telefonos = await this.#telefonoService.listar();
      res.status(200).json({ telefonos });
    } catch (error) {
      next(error);
    }
  };

  listarPorUsuario = async (req, res, next) => {
    try {
      const telefonos = await this.#telefonoService.listarPorUsuario(req.params.usuarioId);
      res.status(200).json({ telefonos });
    } catch (error) {
      next(error);
    }
  };

  crear = async (req, res, next) => {
    try {
      const telefono = await this.#telefonoService.crear(req.body);
      res.status(201).json({ telefono });
    } catch (error) {
      next(error);
    }
  };

  actualizar = async (req, res, next) => {
    try {
      const telefono = await this.#telefonoService.actualizar(req.params.id, req.body);
      res.status(200).json({ telefono });
    } catch (error) {
      next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      const resultado = await this.#telefonoService.eliminar(req.params.id);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };
}
