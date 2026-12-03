import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { HttpClientWithRetryDecorator } from '../src/patterns/httpClientDecorator.js';
import { GestionClientService } from '../src/services/gestionClientService.js';
import { JwtService } from '../src/services/jwtService.js';
import { ServiceUnavailableError } from '../src/utils/errors.js';

const SECRET = 'secreto_test_jwt_123456';

const startServer = async (app) => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve))
  };
};

test('Generación de PDF con datos completos, sin registros, vacío y protección JWT', async () => {
  const personasMock = [
    {
      id: 1,
      nombres: 'Sofía Andrea',
      apellidos: 'Peña Martínez',
      fechaNacimiento: '1995-04-18',
      edad: 31,
      ciudad: 'Bogotá',
      telefonos: [
        { id: 1, numero: '+573001234567', tipo: 'Celular', activo: true },
        { id: 2, numero: '6012345678', tipo: 'Trabajo', activo: false }
      ],
      perfilesSociales: [
        { redSocialId: 1, nombreRed: 'LinkedIn', urlPerfil: 'https://www.linkedin.com/in/sofia-pena' }
      ]
    },
    {
      id: 2,
      nombres: 'Valentina',
      apellidos: 'Quiñones Castaño',
      fechaNacimiento: '1998-07-25',
      edad: 28,
      ciudad: 'Cali',
      telefonos: [],
      perfilesSociales: []
    }
  ];

  let retornarVacio = false;
  const app = createApp({
    jwtService: new JwtService(SECRET),
    gestionClientService: {
      async obtenerPersonasCompletas() {
        return retornarVacio ? [] : personasMock;
      }
    }
  });

  const srv = await startServer(app);
  const token = jwt.sign({ sub: 1, correo: 'reportes@ejemplo.com', nombre: 'Admin' }, SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h'
  });

  try {
    // 1. Health check
    const rootRes = await fetch(`${srv.baseUrl}/`);
    assert.equal(rootRes.status, 200);

    // 2. Sin token -> 401
    const noAuthRes = await fetch(`${srv.baseUrl}/api/reportes/personas`);
    assert.equal(noAuthRes.status, 401);

    // 3. PDF con personas
    const pdfRes = await fetch(`${srv.baseUrl}/api/reportes/personas`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');
    assert.match(
      pdfRes.headers.get('content-disposition') || '',
      /^attachment; filename="reporte_personas_\d{4}-\d{2}-\d{2}\.pdf"$/
    );

    const pdfBuffer = Buffer.from(await pdfRes.arrayBuffer());
    assert.equal(pdfBuffer.subarray(0, 5).toString('ascii'), '%PDF-');
    assert.ok(pdfBuffer.length > 1000);

    // 4. PDF sin personas registradas
    retornarVacio = true;
    const emptyPdfRes = await fetch(`${srv.baseUrl}/api/reportes/personas`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(emptyPdfRes.status, 200);
    const emptyBuf = Buffer.from(await emptyPdfRes.arrayBuffer());
    assert.equal(emptyBuf.subarray(0, 5).toString('ascii'), '%PDF-');
  } finally {
    await srv.close();
  }
});

test('Decorator reintenta ante 503 y responde JSON 503 si gestión no responde', async () => {
  let intentos = 0;
  const failingClient = {
    async getJson() {
      intentos += 1;
      throw new ServiceUnavailableError('Servicio temporalmente suspendido');
    }
  };

  const decorated = new HttpClientWithRetryDecorator(failingClient, {
    maxRetries: 2,
    delayMs: 10
  });
  const gestionClientService = new GestionClientService({
    baseUrl: 'http://127.0.0.1:9999',
    httpClient: decorated
  });

  const app = createApp({
    jwtService: new JwtService(SECRET),
    gestionClientService
  });

  const srv = await startServer(app);
  const token = jwt.sign({ sub: 1, correo: 'reportes@ejemplo.com', nombre: 'Admin' }, SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h'
  });

  try {
    const res = await fetch(`${srv.baseUrl}/api/reportes/personas`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(res.status, 503);
    assert.equal(intentos, 3); // 1 intento inicial + 2 reintentos
    const body = await res.json();
    assert.ok(body.error);
    assert.ok(Array.isArray(body.detalles));
  } finally {
    await srv.close();
  }
});
