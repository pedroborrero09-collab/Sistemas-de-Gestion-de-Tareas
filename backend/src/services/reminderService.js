const cron = require('node-cron');
const nodemailer = require('nodemailer');
const Task = require('../models/Task');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const iniciarRecordatorios = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log('Recordatorios por correo en pausa: falta configurar EMAIL_USER y EMAIL_PASS en .env');
    return;
  }

  cron.schedule('* * * * *', async () => {
    try {
      const ahora = new Date();
      const en24Horas = new Date(ahora.getTime() + 24 * 60 * 60 * 1000);

      const tareasProximas = await Task.find({
        completada: false,
        recordatorioEnviado: false,
        fechaVencimiento: { $gte: ahora, $lte: en24Horas },
      }).populate('usuario', 'nombre email');

      for (const tarea of tareasProximas) {
        if (!tarea.usuario || !tarea.usuario.email) continue;

        await transporter.sendMail({
          from: `"Gestor de Tareas" <${process.env.EMAIL_USER}>`,
          to: tarea.usuario.email,
          subject: `Recordatorio: "${tarea.titulo}" vence pronto`,
          text: `Hola ${tarea.usuario.nombre},\n\nTu tarea "${tarea.titulo}" (categoría: ${tarea.categoria}) vence el ${new Date(tarea.fechaVencimiento).toLocaleString('es-MX')}.\n\nNo olvides completarla a tiempo.`,
        });

        tarea.recordatorioEnviado = true;
        await tarea.save();
        console.log(`Recordatorio enviado a ${tarea.usuario.email} por "${tarea.titulo}"`);
      }
    } catch (error) {
      console.error('Error enviando recordatorios:', error.message);
    }
  });

  console.log('Servicio de recordatorios activado');
};

module.exports = iniciarRecordatorios;