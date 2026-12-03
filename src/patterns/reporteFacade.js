import { PersonaReporte } from '../models/PersonaReporte.js';

/**
 * Patrón Facade: simplifica la generación del reporte PDF coordinando
 * la consulta HTTPS a gestión de personal, el mapeo de entidades y la construcción del documento.
 */
export class ReportePersonasFacade {
  #gestionClientService;
  #pdfGeneratorService;

  constructor({ gestionClientService, pdfGeneratorService }) {
    this.#gestionClientService = gestionClientService;
    this.#pdfGeneratorService = pdfGeneratorService;
  }

  async generarReporte({ usuarioSolicitante, authorizationHeader }) {
    const usuariosCrudos = await this.#gestionClientService.obtenerPersonasCompletas(
      authorizationHeader
    );

    const personas = usuariosCrudos.map((item) => new PersonaReporte(item));

    const pdfBuffer = await this.#pdfGeneratorService.generarPdfPersonas({
      personas,
      solicitadoPor: usuarioSolicitante?.correo || 'Usuario autenticado',
      fechaGeneracion: new Date()
    });

    const fechaArchivo = new Date().toISOString().slice(0, 10);
    return {
      buffer: pdfBuffer,
      filename: `reporte_personas_${fechaArchivo}.pdf`
    };
  }
}
