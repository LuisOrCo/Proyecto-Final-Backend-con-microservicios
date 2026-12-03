export class RedSocialController {
  #redSocialService;

  constructor(redSocialService) {
    this.#redSocialService = redSocialService;
  }

  listar = async (_req, res, next) => {
    try {
      const redesSociales = await this.#redSocialService.listar();
      res.status(200).json({ redesSociales });
    } catch (error) {
      next(error);
    }
  };

  crear = async (req, res, next) => {
    try {
      const redSocial = await this.#redSocialService.crear(req.body);
      res.status(201).json({ redSocial });
    } catch (error) {
      next(error);
    }
  };

  actualizar = async (req, res, next) => {
    try {
      const redSocial = await this.#redSocialService.actualizar(req.params.id, req.body);
      res.status(200).json({ redSocial });
    } catch (error) {
      next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      const resultado = await this.#redSocialService.eliminar(req.params.id);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };
}
