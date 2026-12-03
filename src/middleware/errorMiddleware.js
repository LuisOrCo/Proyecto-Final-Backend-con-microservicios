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

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Cuerpo JSON mal formado',
      detalles: [{ campo: 'body', mensaje: 'Verifica la sintaxis del JSON enviado' }]
    });
  }

  console.error('[srv-autenticacion] Error no controlado:', err);
  return res.status(500).json({
    error: 'Error interno del servidor',
    detalles: []
  });
};
