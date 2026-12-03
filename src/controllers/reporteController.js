export class ReporteController {
  #reporteFacade;

  constructor(reporteFacade) {
    this.#reporteFacade = reporteFacade;
  }

  generarPersonasPdf = async (req, res, next) => {
    try {
      const { buffer, filename } = await this.#reporteFacade.generarReporte({
        usuarioSolicitante: req.usuario,
        authorizationHeader: req.headers.authorization
      });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length);
      res.status(200).send(buffer);
    } catch (error) {
      next(error);
    }
  };
}
