import emailjs from '@emailjs/nodejs';
import { env } from '../config/env.js';
import { BadGatewayError } from '../utils/errors.js';

export class EmailService {
  async sendVerificationEmail({ correo, nombre, codigo, expiraMinutos }) {
    const { serviceId, templateId, publicKey, privateKey } = env.emailjs;

    if (!serviceId || !templateId || !publicKey || !privateKey) {
      throw new BadGatewayError('Configuración de EmailJS incompleta en el servidor');
    }

    try {
      await emailjs.send(
        serviceId,
        templateId,
        {
          to_email: correo,
          to_name: nombre,
          codigo,
          expira_minutos: String(expiraMinutos)
        },
        {
          publicKey,
          privateKey
        }
      );
      return { enviado: true };
    } catch (error) {
      console.error('[EmailService] Error enviando correo con EmailJS:', error?.message || error);
      throw new BadGatewayError('No se pudo enviar el correo de verificación');
    }
  }
}
