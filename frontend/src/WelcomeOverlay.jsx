import { useEffect, useRef, useState } from "react";
import "./WelcomeOverlay.css";

export default function WelcomeOverlay({ nombre, onDone }) {
  const [closing, setClosing] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const fadeTimer = setTimeout(() => setClosing(true), 1500);
    const doneTimer = setTimeout(() => {
      if (onDoneRef.current) onDoneRef.current();
    }, 1900);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  return (
    <div className={`welcome-overlay ${closing ? "is-closing" : ""}`}>
      <div className="welcome-card">
        <div className="welcome-badge" aria-hidden="true">
          ✓
        </div>
        <h2 className="welcome-title">
          {nombre ? `¡Bienvenido, ${nombre}!` : "¡Bienvenido!"}
        </h2>
        <p className="welcome-subtitle">Preparando tu espacio de tareas...</p>
        <div className="welcome-bar-track">
          <div className="welcome-bar-fill" />
        </div>
      </div>
    </div>
  );
}