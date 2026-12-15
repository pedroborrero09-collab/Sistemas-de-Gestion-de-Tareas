import { useState, useEffect, useRef } from 'react';
import api from './api';
import WelcomeOverlay from './WelcomeOverlay';
import './App.css';

const CATEGORIAS = ['General', 'Trabajo', 'Estudio', 'Personal'];

const aFormatoLocal = (fechaIso) => {
  const d = new Date(fechaIso);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

function FondoAnimado() {
  return (
    <div className="bg-animated" aria-hidden="true">
      <div className="blob blob-1" />
      <div className="blob blob-2" />
      <div className="blob blob-3" />
      <div className="blob blob-4" />
      <div className="blob blob-5" />
      <div className="blob blob-6" />
    </div>
  );
}

function CustomSelect({ value, onChange, opciones, className = '' }) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const cerrarAlClickAfuera = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setAbierto(false);
      }
    };
    document.addEventListener('mousedown', cerrarAlClickAfuera);
    return () => document.removeEventListener('mousedown', cerrarAlClickAfuera);
  }, []);

  const seleccionActual = opciones.find((op) => op.value === value);

  return (
    <div ref={ref} className={`custom-select ${abierto ? 'is-open' : ''} ${className}`}>
      <button
        type="button"
        className="custom-select-trigger"
        onClick={() => setAbierto((prev) => !prev)}
      >
        <span>{seleccionActual ? seleccionActual.label : value}</span>
        <svg className="custom-select-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      <div className="custom-select-menu">
        {opciones.map((op) => (
          <button
            key={op.value}
            type="button"
            className={`custom-select-option ${op.value === value ? 'is-selected' : ''}`}
            onClick={() => {
              onChange(op.value);
              setAbierto(false);
            }}
          >
            {op.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function App() {
  const [usuario, setUsuario] = useState(() => {
    const guardado = localStorage.getItem('usuario');
    return guardado ? JSON.parse(guardado) : null;
  });

  const [showWelcome, setShowWelcome] = useState(false);
  const [modoRegistro, setModoRegistro] = useState(false);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const [tareas, setTareas] = useState([]);
  const [filtroCategoria, setFiltroCategoria] = useState('Todas');
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('18:00');
  const [categoria, setCategoria] = useState('General');
  const [editandoId, setEditandoId] = useState(null);

  const opcionesFormulario = CATEGORIAS.map((cat) => ({ value: cat, label: cat }));
  const opcionesFiltro = [
    { value: 'Todas', label: 'Todas las categorías' },
    ...opcionesFormulario,
  ];

  const cargarTareas = async (cat = filtroCategoria) => {
    try {
      const query = cat !== 'Todas' ? `?categoria=${encodeURIComponent(cat)}` : '';
      const { data } = await api.get(`/tasks${query}`);
      setTareas(data);
    } catch (err) {
      if (err.response?.status === 401) {
        cerrarSesion();
      }
    }
  };

  useEffect(() => {
    if (usuario) {
      cargarTareas(filtroCategoria);
    }
  }, [usuario, filtroCategoria]);

  const manejarAuth = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const ruta = modoRegistro ? '/auth/register' : '/auth/login';
      const payload = modoRegistro ? { nombre, email, password } : { email, password };
      const { data } = await api.post(ruta, payload);

      localStorage.setItem('token', data.token);
      localStorage.setItem('usuario', JSON.stringify(data.usuario));
      setUsuario(data.usuario);
      setShowWelcome(true);
      setNombre('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Ocurrió un error al autenticar.');
    }
  };

  const cerrarSesion = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    setUsuario(null);
    setTareas([]);
  };

  const aplicarAtajo = (minutosExtra, horaFija = null) => {
    const objetivo = new Date(Date.now() + minutosExtra * 60000);
    const local = aFormatoLocal(objetivo.toISOString());
    setFecha(local.slice(0, 10));
    setHora(horaFija || local.slice(11, 16));
  };

  const guardarTarea = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const fechaVencimiento = new Date(`${fecha}T${hora}`).toISOString();
      const payload = { titulo, descripcion, fechaVencimiento, categoria };
      if (editandoId) {
        await api.put(`/tasks/${editandoId}`, payload);
      } else {
        await api.post('/tasks', payload);
      }
      limpiarFormulario();
      cargarTareas();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo guardar la tarea.');
    }
  };

  const limpiarFormulario = () => {
    setEditandoId(null);
    setTitulo('');
    setDescripcion('');
    setFecha('');
    setHora('18:00');
    setCategoria('General');
  };

  const empezarEdicion = (tarea) => {
    const local = aFormatoLocal(tarea.fechaVencimiento);
    setEditandoId(tarea._id);
    setTitulo(tarea.titulo);
    setDescripcion(tarea.descripcion || '');
    setFecha(local.slice(0, 10));
    setHora(local.slice(11, 16));
    setCategoria(tarea.categoria || 'General');
  };

  const alternarCompletada = async (tarea) => {
    const nuevoEstado = !tarea.completada;
    setTareas((prev) =>
      prev.map((t) => (t._id === tarea._id ? { ...t, completada: nuevoEstado } : t))
    );
    try {
      await api.put(`/tasks/${tarea._id}`, { completada: nuevoEstado });
    } catch {
      setTareas((prev) =>
        prev.map((t) => (t._id === tarea._id ? { ...t, completada: !nuevoEstado } : t))
      );
      setError('No se pudo actualizar el estado.');
    }
  };

  const eliminarTarea = async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      cargarTareas();
    } catch {
      setError('No se pudo eliminar la tarea.');
    }
  };

  if (!usuario) {
    return (
      <>
        <FondoAnimado />
        <div key="auth" className="auth-container screen-enter">
          <div className="card auth-card">
            <h1>Gestor de Tareas</h1>
            <p className="subtitle">
              {modoRegistro ? 'Crea tu cuenta para organizar tus actividades' : 'Inicia sesión para ver tus tareas'}
            </p>

            {error && <div className="error-msg">{error}</div>}

            <form onSubmit={manejarAuth}>
              {modoRegistro && (
                <div className="field">
                  <label>Nombre</label>
                  <input
                    type="text"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Tu nombre"
                    required
                  />
                </div>
              )}
              <div className="field">
                <label>Correo electrónico</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  required
                />
              </div>
              <div className="field">
                <label>Contraseña</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  minLength={6}
                  required
                />
              </div>
              <button type="submit" className="btn-primary">
                {modoRegistro ? 'Registrarse' : 'Iniciar sesión'}
              </button>
            </form>

            <button
              type="button"
              className="btn-link"
              onClick={() => {
                setModoRegistro(!modoRegistro);
                setError('');
              }}
            >
              {modoRegistro ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <FondoAnimado />
      {showWelcome && <WelcomeOverlay nombre={usuario?.nombre} onDone={() => setShowWelcome(false)} />}
      <div key="dashboard" className="app-container screen-enter">
        <header className="topbar">
          <div>
            <h1>Mis Tareas</h1>
            <span className="user-badge">Hola, {usuario.nombre}</span>
          </div>
          <button onClick={cerrarSesion} className="btn-outline">
            Cerrar sesión
          </button>
        </header>

        {error && <div className="error-msg">{error}</div>}

        <div className="main-grid">
          <section className="card">
            <h2>{editandoId ? 'Editar tarea' : 'Nueva tarea'}</h2>
            <form onSubmit={guardarTarea}>
              <div className="field">
                <label>Título</label>
                <input
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ej. Entregar proyecto integrador"
                  required
                />
              </div>
              <div className="field">
                <label>Descripción</label>
                <textarea
                  rows="3"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  placeholder="Detalles opcionales..."
                />
              </div>
              <div className="field">
                <label>Categoría</label>
                <CustomSelect
                  value={categoria}
                  onChange={setCategoria}
                  opciones={opcionesFormulario}
                />
              </div>
              <div className="field">
                <label>Vencimiento</label>
                <div className="quick-dates">
                  <button type="button" onClick={() => aplicarAtajo(15)} className="btn-chip">
                    En 15 min
                  </button>
                  <button type="button" onClick={() => aplicarAtajo(120)} className="btn-chip">
                    Hoy +2h
                  </button>
                  <button type="button" onClick={() => aplicarAtajo(1440, '09:00')} className="btn-chip">
                    Mañana 9am
                  </button>
                </div>
                <div className="date-time-row">
                  <input
                    type="date"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    required
                  />
                  <input
                    type="time"
                    value={hora}
                    onChange={(e) => setHora(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  {editandoId ? 'Guardar cambios' : 'Agregar tarea'}
                </button>
                {editandoId && (
                  <button type="button" onClick={limpiarFormulario} className="btn-outline">
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="card">
            <div className="list-header">
              <h2>Lista de tareas ({tareas.length})</h2>
              <CustomSelect
                value={filtroCategoria}
                onChange={setFiltroCategoria}
                opciones={opcionesFiltro}
                className="filter-custom-select"
              />
            </div>

            {tareas.length === 0 ? (
              <p className="empty-msg">No hay tareas en esta categoría todavía.</p>
            ) : (
              <ul className="task-list">
                {tareas.map((tarea) => {
                  const estaVencida =
                    !tarea.completada && new Date(tarea.fechaVencimiento) < new Date();

                  return (
                    <li
                      key={tarea._id}
                      className={`task-item ${tarea.completada ? 'done' : ''} ${estaVencida ? 'expired' : ''}`}
                    >
                      <div className="task-info">
                        <div className="task-title-row">
                          <strong>{tarea.titulo}</strong>
                          <span className="tag">{tarea.categoria}</span>
                          {estaVencida && <span className="tag tag-expired">Vencida</span>}
                          {tarea.recordatorioEnviado && (
                            <span className="tag tag-mail">Recordatorio enviado</span>
                          )}
                        </div>
                        {tarea.descripcion && <p className="task-desc">{tarea.descripcion}</p>}
                        <small className="task-date">
                          Vence: {new Date(tarea.fechaVencimiento).toLocaleString('es-MX')}
                        </small>
                      </div>
                      <div className="task-actions">
                        <button
                          onClick={() => alternarCompletada(tarea)}
                          className={`btn-status ${tarea.completada ? 'is-done' : ''}`}
                        >
                          {tarea.completada ? 'Completado' : 'Pendiente'}
                        </button>
                        <button onClick={() => empezarEdicion(tarea)} className="btn-small">
                          Editar
                        </button>
                        <button onClick={() => eliminarTarea(tarea._id)} className="btn-small btn-danger">
                          Eliminar
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

export default App;