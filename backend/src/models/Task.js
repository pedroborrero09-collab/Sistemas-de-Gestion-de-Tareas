const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    titulo: {
      type: String,
      required: true,
      trim: true,
    },
    descripcion: {
      type: String,
      default: '',
      trim: true,
    },
    fechaVencimiento: {
      type: Date,
      required: true,
    },
    categoria: {
      type: String,
      default: 'General',
      trim: true,
    },
    completada: {
      type: Boolean,
      default: false,
    },
    recordatorioEnviado: {
      type: Boolean,
      default: false,
    },
    avisoVencidaEnviado: {
      type: Boolean,
      default: false,
    },
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);