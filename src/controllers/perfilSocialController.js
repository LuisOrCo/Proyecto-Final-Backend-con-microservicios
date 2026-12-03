export class PerfilSocialController {
  #perfilSocialService;

  constructor(perfilSocialService) {
    this.#perfilSocialService = perfilSocialService;
  }

  listar = async (_req, res, next) => {
    try {
      const perfilesSociales = await this.#perfilSocialService.listar();
      res.status(200).json({ perfilesSociales });
    } catch (error) {
      next(error);
    }
  };

  listarPorUsuario = async (req, res, next) => {
    try {
      const perfilesSociales = await this.#perfilSocialService.listarPorUsuario(req.params.usuarioId);
      res.status(200).json({ perfilesSociales });
    } catch (error) {
      next(error);
    }
  };

  crear = async (req, res, next) => {
    try {
      const perfilSocial = await this.#perfilSocialService.crear(req.body);
      res.status(201).json({ perfilSocial });
    } catch (error) {
      next(error);
    }
  };

  actualizar = async (req, res, next) => {
    try {
      const perfilSocial = await this.#perfilSocialService.actualizar(
        req.params.redSocialId,
        req.params.usuarioId,
        req.body
      );
      res.status(200).json({ perfilSocial });
    } catch (error) {
      next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      const resultado = await this.#perfilSocialService.eliminar(
        req.params.redSocialId,
        req.params.usuarioId
      );
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };
}
