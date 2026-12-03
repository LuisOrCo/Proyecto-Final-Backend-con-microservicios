# Backend con Microservicios, OAuth 2.0 y Reportes en PDF

Solución backend en **Node.js (v20.12+)** y **Express**, organizada en tres microservicios independientes desplegables por separado desde sus respectivas ramas, conectados a **PostgreSQL en Supabase** y listos para ser consumidos desde **React Native** o **Postman**.

---

## 1. Arquitectura del sistema

```mermaid
flowchart TD
    C["Cliente (App React Native / Postman)"] -->|"HTTPS"| A["1. srv-autenticacion (3001)"]
    C -->|"HTTPS + Bearer JWT"| G["2. srv-gestion (3000)"]
    C -->|"HTTPS + Bearer JWT"| R["3. srv-reportes (3002)"]
    R -->|"HTTPS + Bearer JWT (reintentos/timeout)"| G
    A -->|"SQL parametrizado"| DB1[("Supabase: esquema authentication")]
    A -->|"OAuth 2.0 / EmailJS"| EXT["Google · Facebook · EmailJS"]
    G -->|"SQL parametrizado"| DB2[("Supabase: esquema personal_management")]
```

### Ramas y servicios desplegados

| Microservicio | Rama Git | Puerto local | Plataforma | Dirección pública (actualizar al desplegar) | Esquema BD |
|---|---|---|---|---|---|
| Documentación y scripts | `main` | — | — | — | — |
| Autenticación | `srv-autenticacion` | `3001` | Render / Vercel | `https://tu-srv-autenticacion.onrender.com` | `authentication` |
| Gestión de personal | `srv-gestion` | `3000` | Render / Vercel | `https://tu-srv-gestion.onrender.com` | `personal_management` |
| Reportes PDF | `srv-reportes` | `3002` | Render / Vercel | `https://tu-srv-reportes.onrender.com` | Sin BD propia |

> Los tres microservicios comparten exactamente el mismo `JWT_SECRET`. Las ramas de servicio no se fusionan entre sí ni en `main`.

---

## 2. Estructura del repositorio

```text
rama main                          ramas srv-* (raíz independiente)
├── README.md                      ├── package.json
├── parametrization/               ├── .env.example
│   ├── 01_schema_authentication.sql   ├── .gitignore
│   ├── 02_schema_personal_management.sql └── src/
│   └── 03_seed_datos_ejemplo.sql          ├── config/
├── postman/                               ├── controllers/
│   └── evaluacion_microservicios...json   ├── middleware/
└── docs/                                  ├── models/
    ├── evidencias/                        ├── patterns/
    └── reporte_ejemplo.pdf                ├── repositories/
                                           ├── routes/
                                           ├── services/
                                           └── utils/
```

---

## 3. Patrones de diseño implementados

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
|---|---|---|---|
| **Strategy** | `srv-autenticacion` (`src/patterns/authStrategy.js`) | Soporta múltiples mecanismos de ingreso (`correo`, `google`, `facebook`) con flujos distintos. | Permite encapsular e intercambiar cada algoritmo de autenticación sin condicionales gigantes en el servicio. |
| **Factory Method** | `srv-autenticacion` (`src/patterns/authStrategyFactory.js`) | Instancia dinámicamente la estrategia adecuada según el proveedor o método pedido. | Desacopla al `AuthService` de la creación concreta de `EmailAuthStrategy`, `GoogleAuthStrategy` y `FacebookAuthStrategy`. |
| **Observer** | `srv-autenticacion` (`src/patterns/authObserver.js`) | Dispara acciones tras el registro o reenvío (`cuenta_registrada`, `verificacion_reenviada`). | Separa la lógica de persistencia de la cuenta del envío de correo vía EmailJS. |
| **Singleton** | `srv-autenticacion` y `srv-gestion` (`src/config/database.js`) | Evita abrir múltiples pools de conexiones hacia Supabase por cada petición HTTP. | Garantiza una única instancia de `DatabaseConnection` reutilizada por todos los repositorios. |
| **Repository** | `srv-autenticacion` y `srv-gestion` (`src/repositories/*.js`) | Aísla las consultas SQL parametrizadas del controlador y del dominio. | Centraliza el mapeo fila → entidad encapsulada y la traducción de códigos de error PostgreSQL (`23505`, `23503`). |
| **Chain of Responsibility** | `srv-gestion` (`src/patterns/validationChain.js`) | Valida múltiples reglas de entrada por campo y acumula todos los errores en un solo paso. | Entrega respuestas `400` claras con el arreglo completo de `detalles` para React Native. |
| **Decorator** | `srv-reportes` (`src/patterns/httpClientDecorator.js`) | Añade timeout, medición de latencia y reintentos ante caídas o suspensión en frío (Render) sobre el cliente HTTP base. | Aumenta la resiliencia de la comunicación inter-servicios sin modificar `BaseHttpClient`. |
| **Facade** | `srv-reportes` (`src/patterns/reporteFacade.js`) | Coordina consulta HTTPS a `srv-gestion`, mapeo a `PersonaReporte` y generación del buffer PDF. | Expone una interfaz única (`generarReporte()`) al controlador ocultando la complejidad del pipeline. |

---

## 4. Paquete npm para generación del PDF

En la rama `srv-reportes` se utiliza **`pdfkit`** (declarado en `dependencies` del `package.json`):

```bash
npm install pdfkit
```

- Genera el PDF directamente en memoria (`Buffer`) sin escribir archivos temporales en disco.
- Soporta tildes y eñes (`áéíóúñÑ`) con fuentes estándar WinAnsi y numeración global `"Página X de Y"` mediante `bufferPages: true`.

---

## 5. Configuración de base de datos y servicios externos

### 5.1 Supabase (PostgreSQL)
1. Crea un proyecto en [Supabase](https://supabase.com/).
2. En **SQL Editor**, ejecuta en orden:
   - `parametrization/01_schema_authentication.sql`
   - `parametrization/02_schema_personal_management.sql`
   - `parametrization/03_seed_datos_ejemplo.sql` (opcional, datos ficticios).
3. Copia la cadena de conexión del **Pooler** en **Connect** (`postgres.[ref]`, SSL habilitado):
   - **Render:** modo *Session*, puerto `5432`, `DB_PREPARE=true`.
   - **Vercel:** modo *Transaction*, puerto `6543`, `DB_PREPARE=false`.

### 5.2 EmailJS
1. En [EmailJS](https://www.emailjs.com/), conecta tu servicio de correo (ej. Gmail) y copia `EMAILJS_SERVICE_ID`.
2. Crea una plantilla de verificación:
   - **To Email:** `{{to_email}}`
   - **Contenido:** incluye `{{to_name}}`, el código `{{codigo}}` y vigencia `{{expira_minutos}}` minutos.
3. En **Account → Security**, habilita **Allow EmailJS API for non-browser applications**.
4. Configura `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY` y `EMAILJS_PRIVATE_KEY` en las variables de entorno de `srv-autenticacion`.

### 5.3 Google OAuth 2.0
1. En [Google Cloud Console](https://console.cloud.google.com/) → **APIs y servicios → Credenciales**, crea un ID de cliente OAuth 2.0 (Aplicación web).
2. Registra en **URIs de redireccionamiento autorizados**:
   - Local: `http://localhost:3001/api/auth/google/callback`
   - Despliegue: `https://tu-srv-autenticacion.../api/auth/google/callback`
3. Agrega tu correo como **Usuario de prueba** en la pantalla de consentimiento mientras la app esté en modo prueba.

### 5.4 Facebook OAuth 2.0
1. En [Meta for Developers](https://developers.facebook.com/), crea una aplicación con **Inicio de sesión con Facebook**.
2. En **URI de redireccionamiento de OAuth válidos**, registra:
   - Local: `http://localhost:3001/api/auth/facebook/callback`
   - Despliegue: `https://tu-srv-autenticacion.../api/auth/facebook/callback`
3. Configura `FACEBOOK_CLIENT_ID` y `FACEBOOK_CLIENT_SECRET` en `srv-autenticacion`.

---

## 6. Variables de entorno

Cada rama de servicio incluye su archivo `.env.example` sin valores secretos:

- **`srv-autenticacion`:** `PORT`, `CORS_ORIGIN`, `DATABASE_URL`, `DB_SSL`, `DB_PREPARE`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `APP_REDIRECT_URL`, `VERIFICATION_CODE_EXPIRES_MINUTES`, `OAUTH_CODE_EXPIRES_MINUTES`, `OAUTH_STATE_EXPIRES_MINUTES`, `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `FACEBOOK_REDIRECT_URI`.
- **`srv-gestion`:** `PORT`, `CORS_ORIGIN`, `DATABASE_URL`, `DB_SSL`, `DB_PREPARE`, `JWT_SECRET`.
- **`srv-reportes`:** `PORT`, `CORS_ORIGIN`, `JWT_SECRET`, `GESTION_SERVICE_URL`, `REQUEST_TIMEOUT_MS`, `HTTP_RETRY_COUNT`, `HTTP_RETRY_DELAY_MS`.

---

## 7. Tabla de endpoints

### Microservicio de Autenticación (`srv-autenticacion`)
| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `GET` | `/` | No | Estado del servicio |
| `POST` | `/api/auth/registro` | No | Registra cuenta pendiente de verificación y envía código por EmailJS (`201` / `409`) |
| `POST` / `GET` | `/api/auth/verificar` | No | Verifica la cuenta con `correo` y `codigo` (máx. 5 intentos, 15 min) |
| `POST` | `/api/auth/reenviar-verificacion` | No | Anula el código previo y envía uno nuevo |
| `POST` | `/api/auth/login` | No | Inicia sesión y emite JWT `HS256` (`401` credenciales, `403` sin verificar) |
| `GET` | `/api/auth/google` | No | Redirige al consentimiento de Google OAuth 2.0 |
| `GET` | `/api/auth/google/callback` | No | Procesa retorno de Google y redirige a `APP_REDIRECT_URL?codigo=...` |
| `GET` | `/api/auth/facebook` | No | Redirige al consentimiento de Facebook OAuth 2.0 |
| `GET` | `/api/auth/facebook/callback` | No | Procesa retorno de Facebook y redirige a `APP_REDIRECT_URL?codigo=...` |
| `POST` | `/api/auth/oauth/token` | No | Intercambia el código temporal OAuth de un solo uso por JWT |
| `GET` | `/api/auth/oauth/resultado` | No | Muestra el `codigo` recibido en pruebas sin app móvil |
| `GET` | `/api/auth/perfil` | JWT | Retorna datos de la cuenta autenticada sin secretos |

### Microservicio de Gestión de Personal (`srv-gestion`)
| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `GET` | `/` | No | Estado del servicio |
| `GET` | `/api/usuarios` | JWT | Lista personas activas (`estado = 1`) con edad calculada |
| `GET` | `/api/usuarios/completo` | JWT | Lista personas activas con sus teléfonos y perfiles sociales |
| `GET` | `/api/usuarios/:id` | JWT | Detalle de persona activa con teléfonos y perfiles |
| `POST` | `/api/usuarios` | JWT | Crea una persona |
| `PUT` | `/api/usuarios/:id` | JWT | Actualiza una persona activa |
| `DELETE` | `/api/usuarios/:id` | JWT | Borrado lógico (`estado = 0`) |
| `GET` | `/api/telefonos` | JWT | Lista todos los teléfonos de personas activas |
| `GET` | `/api/telefonos/usuario/:usuarioId` | JWT | Lista teléfonos de una persona |
| `POST` | `/api/telefonos` | JWT | Registra teléfono (`Celular`, `Fijo`, `Trabajo`, `Otro`) |
| `PUT` | `/api/telefonos/:id` | JWT | Actualiza un teléfono |
| `DELETE` | `/api/telefonos/:id` | JWT | Elimina un teléfono |
| `GET` | `/api/redes-sociales` | JWT | Lista redes sociales |
| `POST` | `/api/redes-sociales` | JWT | Crea una red social |
| `PUT` | `/api/redes-sociales/:id` | JWT | Actualiza una red social |
| `DELETE` | `/api/redes-sociales/:id` | JWT | Elimina red social (`409` si tiene perfiles asociados) |
| `GET` | `/api/perfiles-sociales` | JWT | Lista perfiles sociales |
| `GET` | `/api/perfiles-sociales/usuario/:usuarioId` | JWT | Lista perfiles sociales de una persona |
| `POST` | `/api/perfiles-sociales` | JWT | Crea perfil social (`409` si la persona ya tiene esa red) |
| `PUT` | `/api/perfiles-sociales/:redSocialId/:usuarioId` | JWT | Actualiza URL de perfil social |
| `DELETE` | `/api/perfiles-sociales/:redSocialId/:usuarioId` | JWT | Elimina perfil social |

### Microservicio de Reportes (`srv-reportes`)
| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `GET` | `/` | No | Estado del servicio |
| `GET` | `/api/reportes/personas` | JWT | Descarga reporte PDF (`Content-Type: application/pdf`) |

Formato estándar de error en los tres servicios:
```json
{
  "error": "Mensaje descriptivo",
  "detalles": [{ "campo": "nombre_campo", "mensaje": "Detalle de validación" }]
}
```

---

## 8. Ejecución local y despliegue

### Instalación y ejecución local
En cada rama (o worktree de servicio):
```bash
cp .env.example .env
# Completa .env con tus credenciales
npm install
npm start
```

Para ejecutar las pruebas unitarias en cada servicio:
```bash
npm test
```

### Despliegue en Render (recomendado)
1. Sube las cuatro ramas (`main`, `srv-autenticacion`, `srv-gestion`, `srv-reportes`) a tu repositorio remoto en GitHub.
2. Crea **3 Web Services** independientes en Render, uno por cada rama `srv-*`:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Carga las variables de entorno en cada servicio (asegurando que `JWT_SECRET` sea idéntico en los tres, que `GESTION_SERVICE_URL` en `srv-reportes` apunte a la URL pública HTTPS de `srv-gestion`, y que `GOOGLE_REDIRECT_URI`, `FACEBOOK_REDIRECT_URI` y `APP_REDIRECT_URL` en `srv-autenticacion` usen la URL pública de `srv-autenticacion`).
