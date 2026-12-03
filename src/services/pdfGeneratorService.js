import PDFDocument from 'pdfkit';

const formatDateTime = (date) => {
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'long',
    timeStyle: 'medium',
    timeZone: 'America/Bogota'
  }).format(date);
};

export class PdfGeneratorService {
  async generarPdfPersonas({ personas, solicitadoPor, fechaGeneracion }) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          margins: { top: 50, bottom: 55, left: 50, right: 50 },
          bufferPages: true,
          info: {
            Title: 'Reporte de Personal Registrado',
            Author: 'Microservicio de Reportes'
          }
        });

        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
        const bottomLimit = doc.page.height - doc.page.margins.bottom - 15;

        const ensureSpace = (neededHeight) => {
          if (doc.y + neededHeight > bottomLimit) {
            doc.addPage();
          }
        };

        // Encabezado del documento
        doc
          .rect(doc.page.margins.left, doc.y, contentWidth, 4)
          .fill('#2b7d00');
        doc.moveDown(0.7);

        doc
          .fillColor('#1c241c')
          .font('Helvetica-Bold')
          .fontSize(18)
          .text('Reporte de Personal Registrado', { width: contentWidth });

        doc.moveDown(0.4);
        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor('#445044')
          .text(`Fecha y hora de generación: ${formatDateTime(fechaGeneracion)}`, {
            width: contentWidth
          })
          .text(`Solicitado por: ${solicitadoPor}`, { width: contentWidth })
          .text(`Total de personas activas: ${personas.length}`, { width: contentWidth });

        doc.moveDown(0.8);
        doc
          .moveTo(doc.page.margins.left, doc.y)
          .lineTo(doc.page.margins.left + contentWidth, doc.y)
          .strokeColor('#dbe2d8')
          .lineWidth(1)
          .stroke();
        doc.moveDown(0.9);

        if (personas.length === 0) {
          doc
            .font('Helvetica-Bold')
            .fontSize(12)
            .fillColor('#556055')
            .text('No hay personas activas registradas en el sistema.', {
              width: contentWidth,
              align: 'center'
            });
        } else {
          personas.forEach((persona, index) => {
            const telefonos = persona.telefonos;
            const perfiles = persona.perfilesSociales;
            const estimatedHeight =
              72 + Math.max(telefonos.length, 1) * 15 + Math.max(perfiles.length, 1) * 15;

            ensureSpace(Math.min(estimatedHeight, 220));

            // Título de la persona
            doc
              .font('Helvetica-Bold')
              .fontSize(12)
              .fillColor('#2b7d00')
              .text(`${index + 1}. ${persona.nombreCompleto}`, { width: contentWidth });

            doc
              .font('Helvetica')
              .fontSize(10)
              .fillColor('#1c241c')
              .text(
                `Fecha de nacimiento: ${persona.fechaNacimiento}   |   Edad: ${persona.edad} años   |   Ciudad: ${persona.ciudad}`,
                { width: contentWidth }
              );

            doc.moveDown(0.35);

            // Teléfonos
            ensureSpace(30);
            doc.font('Helvetica-Bold').fontSize(10).fillColor('#1c241c').text('Teléfonos:', {
              width: contentWidth
            });
            doc.font('Helvetica').fontSize(9.5).fillColor('#333d33');
            if (telefonos.length === 0) {
              doc.text('  • Sin registros', { width: contentWidth });
            } else {
              for (const tel of telefonos) {
                ensureSpace(18);
                const estadoTexto = tel.activo ? 'Activo' : 'Inactivo';
                doc.text(`  • ${tel.numero} (${tel.tipo}) — ${estadoTexto}`, {
                  width: contentWidth
                });
              }
            }

            doc.moveDown(0.25);

            // Perfiles sociales
            ensureSpace(30);
            doc
              .font('Helvetica-Bold')
              .fontSize(10)
              .fillColor('#1c241c')
              .text('Perfiles sociales:', { width: contentWidth });
            doc.font('Helvetica').fontSize(9.5).fillColor('#333d33');
            if (perfiles.length === 0) {
              doc.text('  • Sin registros', { width: contentWidth });
            } else {
              for (const perfil of perfiles) {
                ensureSpace(18);
                const red = perfil.nombreRed || `Red #${perfil.redSocialId}`;
                doc.text(`  • ${red}: ${perfil.urlPerfil}`, { width: contentWidth });
              }
            }

            doc.moveDown(0.7);
            ensureSpace(12);
            doc
              .moveTo(doc.page.margins.left, doc.y)
              .lineTo(doc.page.margins.left + contentWidth, doc.y)
              .strokeColor('#e7ece5')
              .lineWidth(0.7)
              .stroke();
            doc.moveDown(0.7);
          });
        }

        // Pie de página con paginación "Página X de Y" en todas las páginas
        const range = doc.bufferedPageRange();
        for (let i = range.start; i < range.start + range.count; i += 1) {
          doc.switchToPage(i);
          const originalBottom = doc.page.margins.bottom;
          doc.page.margins.bottom = 0;
          doc
            .font('Helvetica')
            .fontSize(9)
            .fillColor('#556055')
            .text(
              `Página ${i - range.start + 1} de ${range.count}`,
              doc.page.margins.left,
              doc.page.height - 35,
              { width: contentWidth, align: 'right', lineBreak: false }
            );
          doc.page.margins.bottom = originalBottom;
        }

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
}
