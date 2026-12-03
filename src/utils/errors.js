export class AppError extends Error {
  constructor(message, statusCode = 500, detalles = []) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.detalles = Array.isArray(detalles) ? detalles : [detalles];
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Datos de entrada inválidos', detalles = []) {
    super(message, 400, detalles);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'No autorizado', detalles = []) {
    super(message, 401, detalles);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Recurso no encontrado', detalles = []) {
    super(message, 404, detalles);
  }
}

export class BadGatewayError extends AppError {
  constructor(message = 'Error al comunicarse con el servicio de gestión de personal', detalles = []) {
    super(message, 502, detalles);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message = 'El servicio de gestión de personal no responde', detalles = []) {
    super(message, 503, detalles);
  }
}
