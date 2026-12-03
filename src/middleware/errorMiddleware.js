import { AppError, NotFoundError } from '../utils/errors.js';

export const notFoundMiddleware = (req, _res, next) => {
  next(new NotFoundError(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
};

export const errorMiddleware = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      detalles: err.detalles
    });
  }

  console.error('[srv-reportes] Error no controlado:', err);
  return res.status(500).json({
    error: 'Error interno al generar el reporte',
    detalles: []
  });
};
