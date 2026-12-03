-- ============================================================================
-- Datos de ejemplo ficticios para personal_management
-- ============================================================================

INSERT INTO personal_management.red_social (nombre, url_base)
VALUES
    ('LinkedIn', 'https://www.linkedin.com'),
    ('GitHub', 'https://github.com'),
    ('Instagram', 'https://www.instagram.com'),
    ('X', 'https://x.com')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO personal_management.usuario (nombres, apellidos, fecha_nacimiento, ciudad, estado)
VALUES
    ('Sofía Andrea', 'Peña Martínez', '1995-04-18', 'Bogotá', 1),
    ('Mateo Alejandro', 'Núñez Córdoba', '1992-11-03', 'Medellín', 1),
    ('Valentina', 'Quiñones Castaño', '1998-07-25', 'Cali', 1),
    ('Sebastián', 'Gómez Álvarez', '1989-02-14', 'Barranquilla', 1);

-- Teléfonos (Sofía tiene 2, Mateo tiene 1 inactivo, Valentina no tiene teléfonos para validar "Sin registros")
INSERT INTO personal_management.telefono (usuario_id, numero, tipo, activo)
SELECT u.id, '+573001234567', 'Celular', TRUE
FROM personal_management.usuario u WHERE u.nombres = 'Sofía Andrea' AND u.apellidos = 'Peña Martínez';

INSERT INTO personal_management.telefono (usuario_id, numero, tipo, activo)
SELECT u.id, '6012345678', 'Trabajo', TRUE
FROM personal_management.usuario u WHERE u.nombres = 'Sofía Andrea' AND u.apellidos = 'Peña Martínez';

INSERT INTO personal_management.telefono (usuario_id, numero, tipo, activo)
SELECT u.id, '+573109876543', 'Celular', FALSE
FROM personal_management.usuario u WHERE u.nombres = 'Mateo Alejandro' AND u.apellidos = 'Núñez Córdoba';

INSERT INTO personal_management.telefono (usuario_id, numero, tipo, activo)
SELECT u.id, '6053456789', 'Fijo', TRUE
FROM personal_management.usuario u WHERE u.nombres = 'Sebastián' AND u.apellidos = 'Gómez Álvarez';

-- Perfiles sociales (Sebastián no tiene perfiles para validar "Sin registros")
INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
SELECT r.id, u.id, 'https://www.linkedin.com/in/sofia-pena-demo'
FROM personal_management.red_social r, personal_management.usuario u
WHERE r.nombre = 'LinkedIn' AND u.nombres = 'Sofía Andrea' AND u.apellidos = 'Peña Martínez'
ON CONFLICT DO NOTHING;

INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
SELECT r.id, u.id, 'https://github.com/sofia-pena-demo'
FROM personal_management.red_social r, personal_management.usuario u
WHERE r.nombre = 'GitHub' AND u.nombres = 'Sofía Andrea' AND u.apellidos = 'Peña Martínez'
ON CONFLICT DO NOTHING;

INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
SELECT r.id, u.id, 'https://www.instagram.com/mateo.nunez.demo'
FROM personal_management.red_social r, personal_management.usuario u
WHERE r.nombre = 'Instagram' AND u.nombres = 'Mateo Alejandro' AND u.apellidos = 'Núñez Córdoba'
ON CONFLICT DO NOTHING;

INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
SELECT r.id, u.id, 'https://github.com/valentina-q-demo'
FROM personal_management.red_social r, personal_management.usuario u
WHERE r.nombre = 'GitHub' AND u.nombres = 'Valentina' AND u.apellidos = 'Quiñones Castaño'
ON CONFLICT DO NOTHING;
