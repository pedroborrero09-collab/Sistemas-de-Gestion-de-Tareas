const express = require('express');
const nodemailer = require('nodemailer');
const Task = require('../models/Task');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const filtro = { usuario: req.userId };
    if (req.query.categoria && req.query.categoria !== 'Todas') {
      filtro.categoria = req.query.categoria;
    }

    const tareas = await Task.find(filtro).sort({ fechaVencimiento: 1 });
    res.json(tareas);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener las tareas.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { titulo, descripcion, fechaVencimiento, categoria } = req.body;

    if (!titulo || !fechaVencimiento) {
      return res.status(400).json({ mensaje: 'Título y fecha de vencimiento son obligatorios.' });
    }

    const tarea = await Task.create({
      titulo,
      descripcion,
      fechaVencimiento,
      categoria: categoria || 'General',
      usuario: req.userId,
    });

    res.status(201).json(tarea);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al crear la tarea.' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const tareaAnterior = await Task.findOne({ _id: req.params.id, usuario: req.userId });
    if (!tareaAnterior) {
      return res.status(404).json({ mensaje: 'Tarea no encontrada.' });
    }

    const datosActualizar = { ...req.body };

    if (req.body.fechaVencimiento) {
      datosActualizar.recordatorioEnviado = false;
      datosActualizar.avisoVencidaEnviado = false;
    }

    const tarea = await Task.findOneAndUpdate(
      { _id: req.params.id, usuario: req.userId },
      datosActualizar,
      { new: true }
    ).populate('usuario', 'nombre email');

    if (
      req.body.completada === true &&
      !tareaAnterior.completada &&
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASS &&
      tarea.usuario?.email
    ) {
      try {
        await transporter.sendMail({
          from: `"Gestor de Tareas" <${process.env.EMAIL_USER}>`,
          to: tarea.usuario.email,
          subject: `Tarea completada: "${tarea.titulo}"`,
          text: `Hola ${tarea.usuario.nombre},\n\nCompletaste tu tarea "${tarea.titulo}" (categoría: ${tarea.categoria}).\n\n¡Buen trabajo!`,
        });
        console.log(`Correo de tarea completada enviado a ${tarea.usuario.email}`);
      } catch (mailError) {
        console.error('No se pudo enviar el correo de completada:', mailError.message);
      }
    }

    res.json(tarea);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al actualizar la tarea.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const tarea = await Task.findOneAndDelete({
      _id: req.params.id,
      usuario: req.userId,
    });

    if (!tarea) {
      return res.status(404).json({ mensaje: 'Tarea no encontrada.' });
    }

    res.json({ mensaje: 'Tarea eliminada correctamente.' });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al eliminar la tarea.' });
  }
});

module.exports = router;