import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { Cuenta } from '../src/models/Cuenta.js';
import { JwtService } from '../src/services/jwtService.js';
import { ConflictError } from '../src/utils/errors.js';

const createInMemoryRepos = () => {
  const cuentas = [];
  const identidades = [];
  const codigosVerif = [];
  const oauthStates = [];
  const oauthCodigos = [];
  let seqCuenta = 1;
  let seqVerif = 1;
  let seqOAuth = 1;

  const cuentaRepository = {
    async findByEmail(correo) {
      const row = cuentas.find((c) => c.correo === correo);
      return row ? new Cuenta(row) : null;
    },
    async findById(id) {
      const row = cuentas.find((c) => c.id === Number(id));
      return row ? new Cuenta(row) : null;
    },
    async create({ correo, nombre, passwordHash = null, verificada = false }) {
      if (cuentas.some((c) => c.correo === correo)) {
        throw new ConflictError('El correo electrónico ya está registrado');
      }
      const row = {
        id: seqCuenta++,
        correo,
        nombre,
        passwordHash,
        verificada,
        creadoEn: new Date(),
        actualizadoEn: new Date()
      };
      cuentas.push(row);
      return new Cuenta(row);
    },
    async markVerified(cuentaId) {
      const row = cuentas.find((c) => c.id === cuentaId);
      if (!row) return null;
      row.verificada = true;
      row.actualizadoEn = new Date();
      return new Cuenta(row);
    },
    async clearPasswordAndVerify(cuentaId) {
      const row = cuentas.find((c) => c.id === cuentaId);
      if (!row) return null;
      row.passwordHash = null;
      row.verificada = true;
      row.actualizadoEn = new Date();
      return new Cuenta(row);
    },
    async upsertOAuthIdentity({ cuentaId, proveedor, proveedorUsuarioId }) {
      const idx = identidades.findIndex(
        (i) => i.cuentaId === cuentaId && i.proveedor === proveedor
      );
      if (idx >= 0) {
        identidades[idx].proveedorUsuarioId = proveedorUsuarioId;
      } else {
        identidades.push({ cuentaId, proveedor, proveedorUsuarioId });
      }
    },
    async findOAuthProvidersByAccountId(cuentaId) {
      return identidades
        .filter((i) => i.cuentaId === cuentaId)
        .map((i) => i.proveedor);
    }
  };

  const tokenRepository = {
    async invalidateVerificationCodes(cuentaId) {
      for (const c of codigosVerif) {
        if (c.cuentaId === cuentaId && !c.usado) c.usado = true;
      }
    },
    async createVerificationCode({ cuentaId, codigoHash, expiraEn, maxIntentos = 5 }) {
      const row = {
        id: seqVerif++,
        cuenta_id: cuentaId,
        cuentaId,
        codigo_hash: codigoHash,
        expira_en: expiraEn,
        intentos: 0,
        max_intentos: maxIntentos,
        usado: false
      };
      codigosVerif.push(row);
      return row;
    },
    async findLatestActiveVerificationCode(cuentaId) {
      const activos = codigosVerif.filter((c) => c.cuentaId === cuentaId && !c.usado);
      return activos.at(-1) || null;
    },
    async incrementVerificationAttempts(codeId, invalidate = false) {
      const row = codigosVerif.find((c) => c.id === codeId);
      if (row) {
        row.intentos += 1;
        if (invalidate) row.usado = true;
      }
    },
    async markVerificationCodeUsed(codeId) {
      const row = codigosVerif.find((c) => c.id === codeId);
      if (row) row.usado = true;
    },
    async createOAuthState({ state, proveedor, expiraEn }) {
      oauthStates.push({ state, proveedor, expiraEn });
    },
    async consumeOAuthState({ state, proveedor }) {
      const idx = oauthStates.findIndex(
        (s) => s.state === state && s.proveedor === proveedor && s.expiraEn > new Date()
      );
      if (idx < 0) return null;
      const [found] = oauthStates.splice(idx, 1);
      return found;
    },
    async createOAuthCode({ codigoHash, cuentaId, expiraEn }) {
      oauthCodigos.push({
        id: seqOAuth++,
        codigoHash,
        cuentaId,
        expiraEn,
        usado: false
      });
    },
    async consumeOAuthCode(codigoHash) {
      const row = oauthCodigos.find(
        (c) => c.codigoHash === codigoHash && !c.usado && c.expiraEn > new Date()
      );
      if (!row) return null;
      row.usado = true;
      return { id: row.id, cuenta_id: row.cuentaId };
    }
  };

  return { cuentaRepository, tokenRepository, cuentas, codigosVerif };
};

const startServer = async (app) => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve))
  };
};

test('Flujo completo de registro, verificación con límite de intentos, login y perfil', async () => {
  const repos = createInMemoryRepos();
  let ultimoCodigoEnviado = null;
  let debeFallarEmail = false;

  const emailService = {
    async sendVerificationEmail({ codigo }) {
      if (debeFallarEmail) {
        throw new Error('Fallo simulado EmailJS');
      }
      ultimoCodigoEnviado = codigo;
      return { enviado: true };
    }
  };

  const jwtService = new JwtService('secreto_test_jwt_123456', '1h');
  const app = createApp({ ...repos, emailService, jwtService });
  const srv = await startServer(app);

  try {
    // 1. Health check GET /
    const health = await fetch(`${srv.baseUrl}/`);
    assert.equal(health.status, 200);
    const healthBody = await health.json();
    assert.equal(healthBody.estado, 'activo');

    // 2. Validación de contraseña débil -> 400
    const badReg = await fetch(`${srv.baseUrl}/api/auth/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'ANA@Ejemplo.com', nombre: 'Ana', password: 'abc' })
    });
    assert.equal(badReg.status, 400);
    const badRegBody = await badReg.json();
    assert.ok(Array.isArray(badRegBody.detalles));

    // 3. Registro exitoso -> 201
    const reg = await fetch(`${srv.baseUrl}/api/auth/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        correo: '  ANA@Ejemplo.com ',
        nombre: 'Ana Pérez',
        password: 'Password123'
      })
    });
    assert.equal(reg.status, 201);
    const regBody = await reg.json();
    assert.equal(regBody.cuenta.correo, 'ana@ejemplo.com');
    assert.equal(regBody.cuenta.passwordHash, undefined);
    assert.equal(regBody.envioCorreo.enviado, true);
    assert.ok(ultimoCodigoEnviado);

    // 4. Correo duplicado -> 409
    const dupReg = await fetch(`${srv.baseUrl}/api/auth/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        correo: 'ana@ejemplo.com',
        nombre: 'Ana Pérez',
        password: 'Password123'
      })
    });
    assert.equal(dupReg.status, 409);

    // 5. Login antes de verificar -> 403
    const loginUnverified = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'ana@ejemplo.com', password: 'Password123' })
    });
    assert.equal(loginUnverified.status, 403);

    // 6. Login con clave incorrecta vs correo inexistente -> mismo 401
    const loginWrongPass = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'ana@ejemplo.com', password: 'WrongPassword1' })
    });
    const loginWrongEmail = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'noexiste@ejemplo.com', password: 'WrongPassword1' })
    });
    assert.equal(loginWrongPass.status, 401);
    assert.equal(loginWrongEmail.status, 401);
    assert.equal((await loginWrongPass.json()).error, (await loginWrongEmail.json()).error);

    // 7. Reenvío anula código anterior
    const primerCodigo = ultimoCodigoEnviado;
    const resend = await fetch(`${srv.baseUrl}/api/auth/reenviar-verificacion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'ana@ejemplo.com' })
    });
    assert.equal(resend.status, 200);
    const segundoCodigo = ultimoCodigoEnviado;

    const tryOldCode = await fetch(`${srv.baseUrl}/api/auth/verificar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'ana@ejemplo.com', codigo: primerCodigo })
    });
    if (primerCodigo !== segundoCodigo) {
      assert.equal(tryOldCode.status, 400);
    }

    // 8. Verificar con código correcto -> 200
    const verifyOk = await fetch(`${srv.baseUrl}/api/auth/verificar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'ana@ejemplo.com', codigo: segundoCodigo })
    });
    assert.equal(verifyOk.status, 200);

    // 9. Login verificado -> 200 con JWT
    const loginOk = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'ana@ejemplo.com', password: 'Password123' })
    });
    assert.equal(loginOk.status, 200);
    const loginBody = await loginOk.json();
    assert.ok(loginBody.token);

    // 10. Perfil sin token -> 401; con token -> 200 sin secretos
    const perfilNoAuth = await fetch(`${srv.baseUrl}/api/auth/perfil`);
    assert.equal(perfilNoAuth.status, 401);

    const perfilOk = await fetch(`${srv.baseUrl}/api/auth/perfil`, {
      headers: { Authorization: `Bearer ${loginBody.token}` }
    });
    assert.equal(perfilOk.status, 200);
    const perfilBody = await perfilOk.json();
    assert.equal(perfilBody.cuenta.correo, 'ana@ejemplo.com');
    assert.equal(perfilBody.cuenta.passwordHash, undefined);

    // 11. Si falla EmailJS al registrar, no detiene el servicio y retorna 201 informando fallo
    debeFallarEmail = true;
    const regFailEmail = await fetch(`${srv.baseUrl}/api/auth/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        correo: 'carlos@ejemplo.com',
        nombre: 'Carlos Ruiz',
        password: 'Password123'
      })
    });
    assert.equal(regFailEmail.status, 201);
    const regFailBody = await regFailEmail.json();
    assert.equal(regFailBody.envioCorreo.enviado, false);
  } finally {
    await srv.close();
  }
});

test('OAuth state inválido, cancelación e intercambio de código de un solo uso', async () => {
  const repos = createInMemoryRepos();
  const jwtService = new JwtService('secreto_test_jwt_123456', '1h');
  const app = createApp({
    ...repos,
    emailService: { sendVerificationEmail: async () => ({ enviado: true }) },
    jwtService
  });
  const srv = await startServer(app);

  try {
    // Cancelación del usuario en OAuth
    const cancelRes = await fetch(`${srv.baseUrl}/api/auth/google/callback?error=access_denied`);
    assert.equal(cancelRes.status, 400);

    // State inválido
    const badState = await fetch(`${srv.baseUrl}/api/auth/google/callback?state=falso&code=123`);
    assert.equal(badState.status, 401);

    // Intercambio de código OAuth inválido -> 401
    const badExchange = await fetch(`${srv.baseUrl}/api/auth/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo: 'invalido' })
    });
    assert.equal(badExchange.status, 401);

    // Ruta /api/auth/oauth/resultado devuelve el código
    const resultRes = await fetch(`${srv.baseUrl}/api/auth/oauth/resultado?codigo=abc123`);
    assert.equal(resultRes.status, 200);
    const resultBody = await resultRes.json();
    assert.equal(resultBody.codigo, 'abc123');
  } finally {
    await srv.close();
  }
});

test('Bloqueo tras 5 intentos fallidos de verificación de correo', async () => {
  const repos = createInMemoryRepos();
  let codigoReal = null;

  const app = createApp({
    ...repos,
    emailService: {
      sendVerificationEmail: async ({ codigo }) => {
        codigoReal = codigo;
        return { enviado: true };
      }
    },
    jwtService: new JwtService('secreto_test_jwt_123456', '1h')
  });
  const srv = await startServer(app);

  try {
    await fetch(`${srv.baseUrl}/api/auth/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        correo: 'intentos@ejemplo.com',
        nombre: 'Usuario Prueba',
        password: 'Password123'
      })
    });

    for (let i = 1; i <= 5; i += 1) {
      const failRes = await fetch(`${srv.baseUrl}/api/auth/verificar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: 'intentos@ejemplo.com', codigo: '000000' })
      });
      assert.equal(failRes.status, 400);
    }

    // Incluso con el código real, ya superó los 5 intentos y quedó invalidado
    const lockedRes = await fetch(`${srv.baseUrl}/api/auth/verificar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'intentos@ejemplo.com', codigo: codigoReal })
    });
    assert.equal(lockedRes.status, 400);
  } finally {
    await srv.close();
  }
});

test('Callback OAuth deduplica doble petición del navegador y mantiene código de un solo uso', async () => {
  const repos = createInMemoryRepos();
  const jwtService = new JwtService('secreto_test_jwt_123456', '1h');
  const app = createApp({
    ...repos,
    emailService: { sendVerificationEmail: async () => ({ enviado: true }) },
    jwtService
  });

  const originalFetch = globalThis.fetch;
  let fbTokenCalls = 0;
  globalThis.fetch = async (url, options) => {
    const urlStr = String(url);
    if (urlStr.startsWith('https://graph.facebook.com/v19.0/oauth/access_token')) {
      fbTokenCalls += 1;
      return new Response(JSON.stringify({ access_token: 'fb_tok_1' }), { status: 200 });
    }
    if (urlStr.startsWith('https://graph.facebook.com/me')) {
      return new Response(
        JSON.stringify({ id: 'fb_123', name: 'Luis Demo', email: 'luis@ejemplo.com' }),
        { status: 200 }
      );
    }
    return originalFetch(url, options);
  };

  const prevFb = { ...env.facebook };
  env.facebook.clientId = 'fb_id';
  env.facebook.clientSecret = 'fb_sec';
  env.facebook.redirectUri = 'http://127.0.0.1/api/auth/facebook/callback';

  const srv = await startServer(app);
  try {
    // 1. Iniciar flujo para crear state válido
    const startRes = await originalFetch(`${srv.baseUrl}/api/auth/facebook`, {
      redirect: 'manual'
    });
    assert.equal(startRes.status, 302);
    const location = new URL(startRes.headers.get('location'));
    const state = location.searchParams.get('state');
    assert.ok(state);

    // 2. Dos peticiones paralelas/repetidas al callback con el mismo state y code
    const cbUrl = `${srv.baseUrl}/api/auth/facebook/callback?state=${state}&code=fb_code_1`;
    const [r1, r2] = await Promise.all([
      originalFetch(cbUrl, { redirect: 'manual' }),
      originalFetch(cbUrl, { redirect: 'manual' })
    ]);

    assert.equal(r1.status, 302);
    assert.equal(r2.status, 302);
    assert.equal(r1.headers.get('location'), r2.headers.get('location'));
    assert.equal(fbTokenCalls, 1);

    const redirectLoc = new URL(r1.headers.get('location'), srv.baseUrl);
    const oauthCodigo = redirectLoc.searchParams.get('codigo');
    assert.ok(oauthCodigo);

    // 3. El código OAuth sigue siendo de un solo uso
    const tokenRes1 = await originalFetch(`${srv.baseUrl}/api/auth/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo: oauthCodigo })
    });
    assert.equal(tokenRes1.status, 200);
    const tokenBody = await tokenRes1.json();
    assert.ok(tokenBody.token);

    const tokenRes2 = await originalFetch(`${srv.baseUrl}/api/auth/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo: oauthCodigo })
    });
    assert.equal(tokenRes2.status, 401);
  } finally {
    Object.assign(env.facebook, prevFb);
    globalThis.fetch = originalFetch;
    await srv.close();
  }
});
