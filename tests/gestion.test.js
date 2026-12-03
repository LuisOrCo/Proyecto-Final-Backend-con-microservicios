import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { PerfilSocial } from '../src/models/PerfilSocial.js';
import { RedSocial } from '../src/models/RedSocial.js';
import { Telefono } from '../src/models/Telefono.js';
import { Usuario } from '../src/models/Usuario.js';
import { JwtService } from '../src/services/jwtService.js';
import { ConflictError } from '../src/utils/errors.js';

const SECRET = 'secreto_test_jwt_123456';

const createInMemoryRepos = () => {
  const usuarios = [];
  const telefonos = [];
  const redes = [];
  const perfiles = [];
  let seqU = 1;
  let seqT = 1;
  let seqR = 1;

  const usuarioRepository = {
    async findAllActive() {
      return usuarios.filter((u) => u.estado === 1).map((u) => new Usuario(u));
    },
    async findByIdActive(id) {
      const row = usuarios.find((u) => u.id === id && u.estado === 1);
      return row ? new Usuario(row) : null;
    },
    async create({ nombres, apellidos, fechaNacimiento, ciudad }) {
      const row = { id: seqU++, nombres, apellidos, fechaNacimiento, ciudad, estado: 1 };
      usuarios.push(row);
      return new Usuario(row);
    },
    async update(id, { nombres, apellidos, fechaNacimiento, ciudad }) {
      const row = usuarios.find((u) => u.id === id && u.estado === 1);
      if (!row) return null;
      Object.assign(row, { nombres, apellidos, fechaNacimiento, ciudad });
      return new Usuario(row);
    },
    async softDelete(id) {
      const row = usuarios.find((u) => u.id === id && u.estado === 1);
      if (!row) return false;
      row.estado = 0;
      return true;
    }
  };

  const telefonoRepository = {
    async findAll() {
      return telefonos
        .filter((t) => usuarios.some((u) => u.id === t.usuarioId && u.estado === 1))
        .map((t) => new Telefono(t));
    },
    async findByUsuarioId(usuarioId) {
      return telefonos.filter((t) => t.usuarioId === usuarioId).map((t) => new Telefono(t));
    },
    async findById(id) {
      const row = telefonos.find((t) => t.id === id);
      return row ? new Telefono(row) : null;
    },
    async create({ usuarioId, numero, tipo, activo }) {
      const row = { id: seqT++, usuarioId, numero, tipo, activo };
      telefonos.push(row);
      return new Telefono(row);
    },
    async update(id, { numero, tipo, activo }) {
      const row = telefonos.find((t) => t.id === id);
      if (!row) return null;
      Object.assign(row, { numero, tipo, activo });
      return new Telefono(row);
    },
    async delete(id) {
      const idx = telefonos.findIndex((t) => t.id === id);
      if (idx < 0) return false;
      telefonos.splice(idx, 1);
      return true;
    }
  };

  const redSocialRepository = {
    async findAll() {
      return redes.map((r) => new RedSocial(r));
    },
    async findById(id) {
      const row = redes.find((r) => r.id === id);
      return row ? new RedSocial(row) : null;
    },
    async create({ nombre, urlBase }) {
      if (redes.some((r) => r.nombre === nombre)) {
        throw new ConflictError('Ya existe una red social con ese nombre');
      }
      const row = { id: seqR++, nombre, urlBase };
      redes.push(row);
      return new RedSocial(row);
    },
    async update(id, { nombre, urlBase }) {
      const row = redes.find((r) => r.id === id);
      if (!row) return null;
      Object.assign(row, { nombre, urlBase });
      return new RedSocial(row);
    },
    async delete(id) {
      const idx = redes.findIndex((r) => r.id === id);
      if (idx < 0) return false;
      if (perfiles.some((p) => p.redSocialId === id)) {
        throw new ConflictError('No se puede eliminar la red social porque tiene perfiles asociados');
      }
      redes.splice(idx, 1);
      return true;
    }
  };

  const perfilSocialRepository = {
    async findAll() {
      return perfiles
        .filter((p) => usuarios.some((u) => u.id === p.usuarioId && u.estado === 1))
        .map((p) => {
          const red = redes.find((r) => r.id === p.redSocialId);
          return new PerfilSocial({ ...p, nombreRed: red?.nombre });
        });
    },
    async findByUsuarioId(usuarioId) {
      return perfiles
        .filter((p) => p.usuarioId === usuarioId)
        .map((p) => {
          const red = redes.find((r) => r.id === p.redSocialId);
          return new PerfilSocial({ ...p, nombreRed: red?.nombre });
        });
    },
    async findByKeys(redSocialId, usuarioId) {
      const row = perfiles.find(
        (p) => p.redSocialId === redSocialId && p.usuarioId === usuarioId
      );
      if (!row) return null;
      const red = redes.find((r) => r.id === row.redSocialId);
      return new PerfilSocial({ ...row, nombreRed: red?.nombre });
    },
    async create({ redSocialId, usuarioId, urlPerfil }) {
      perfiles.push({ redSocialId, usuarioId, urlPerfil });
      return this.findByKeys(redSocialId, usuarioId);
    },
    async update(redSocialId, usuarioId, { urlPerfil }) {
      const row = perfiles.find(
        (p) => p.redSocialId === redSocialId && p.usuarioId === usuarioId
      );
      if (!row) return null;
      row.urlPerfil = urlPerfil;
      return this.findByKeys(redSocialId, usuarioId);
    },
    async delete(redSocialId, usuarioId) {
      const idx = perfiles.findIndex(
        (p) => p.redSocialId === redSocialId && p.usuarioId === usuarioId
      );
      if (idx < 0) return false;
      perfiles.splice(idx, 1);
      return true;
    }
  };

  return { usuarioRepository, telefonoRepository, redSocialRepository, perfilSocialRepository };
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

test('Protección JWT, CRUD completo y reglas de negocio en srv-gestion', async () => {
  const repos = createInMemoryRepos();
  const app = createApp({ ...repos, jwtService: new JwtService(SECRET) });
  const srv = await startServer(app);

  const token = jwt.sign({ sub: 1, correo: 'tester@ejemplo.com', nombre: 'Tester' }, SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h'
  });

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };

  try {
    // 1. Health check público
    const rootRes = await fetch(`${srv.baseUrl}/`);
    assert.equal(rootRes.status, 200);

    // 2. Ruta protegida sin token -> 401
    const noAuthRes = await fetch(`${srv.baseUrl}/api/usuarios`);
    assert.equal(noAuthRes.status, 401);

    // 3. Fecha de nacimiento futura -> 400
    const futureRes = await fetch(`${srv.baseUrl}/api/usuarios`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        nombres: 'Lucía',
        apellidos: 'Méndez',
        fechaNacimiento: '2099-01-01',
        ciudad: 'Bogotá'
      })
    });
    assert.equal(futureRes.status, 400);

    // 4. Crear persona ignorando edad/estado enviados por cliente -> 201
    const createUserRes = await fetch(`${srv.baseUrl}/api/usuarios`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        nombres: 'Lucía',
        apellidos: 'Méndez',
        fechaNacimiento: '2000-01-10',
        ciudad: 'Bogotá',
        edad: 999,
        estado: 0
      })
    });
    assert.equal(createUserRes.status, 201);
    const { usuario } = await createUserRes.json();
    assert.equal(usuario.estado, 1);
    assert.ok(usuario.edad >= 25 && usuario.edad < 99);

    // 5. Crear teléfono con tipo inválido -> 400; válido -> 201
    const badTelRes = await fetch(`${srv.baseUrl}/api/telefonos`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ usuarioId: usuario.id, numero: '123', tipo: 'Fax' })
    });
    assert.equal(badTelRes.status, 400);

    const telRes = await fetch(`${srv.baseUrl}/api/telefonos`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ usuarioId: usuario.id, numero: '+573001112233', tipo: 'Celular' })
    });
    assert.equal(telRes.status, 201);

    // 6. Crear red social y perfil social; duplicado -> 409; borrar red con perfiles -> 409
    const redRes = await fetch(`${srv.baseUrl}/api/redes-sociales`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ nombre: 'LinkedIn', urlBase: 'https://linkedin.com' })
    });
    assert.equal(redRes.status, 201);
    const { redSocial } = await redRes.json();

    const perfilRes = await fetch(`${srv.baseUrl}/api/perfiles-sociales`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        redSocialId: redSocial.id,
        usuarioId: usuario.id,
        urlPerfil: 'https://linkedin.com/in/lucia-demo'
      })
    });
    assert.equal(perfilRes.status, 201);

    const dupPerfilRes = await fetch(`${srv.baseUrl}/api/perfiles-sociales`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        redSocialId: redSocial.id,
        usuarioId: usuario.id,
        urlPerfil: 'https://linkedin.com/in/lucia-demo-2'
      })
    });
    assert.equal(dupPerfilRes.status, 409);

    const delRedConflict = await fetch(`${srv.baseUrl}/api/redes-sociales/${redSocial.id}`, {
      method: 'DELETE',
      headers: authHeaders
    });
    assert.equal(delRedConflict.status, 409);

    // 7. Detalle de persona y listado completo incluyen teléfonos y perfiles
    const detailRes = await fetch(`${srv.baseUrl}/api/usuarios/${usuario.id}`, {
      headers: authHeaders
    });
    assert.equal(detailRes.status, 200);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.usuario.telefonos.length, 1);
    assert.equal(detailBody.usuario.perfilesSociales.length, 1);

    const completeRes = await fetch(`${srv.baseUrl}/api/usuarios/completo`, {
      headers: authHeaders
    });
    assert.equal(completeRes.status, 200);
    const completeBody = await completeRes.json();
    assert.equal(completeBody.usuarios.length, 1);

    // 8. Borrado lógico excluye a la persona de listados
    const delUserRes = await fetch(`${srv.baseUrl}/api/usuarios/${usuario.id}`, {
      method: 'DELETE',
      headers: authHeaders
    });
    assert.equal(delUserRes.status, 200);

    const listAfterDel = await fetch(`${srv.baseUrl}/api/usuarios`, {
      headers: authHeaders
    });
    assert.equal((await listAfterDel.json()).usuarios.length, 0);
  } finally {
    await srv.close();
  }
});
