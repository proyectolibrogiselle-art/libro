'use client';

import React, { useEffect, useState } from 'react';
import Fold from '@/components/Fold';
import s from './AuthorTrajectory.module.css';

/** Semblanza, formación y trayectoria de la autora (texto entregado por ella el 27-12-2026). */
export default function AuthorTrajectory() {
  const [open, setOpen] = useState(false);

  // La sección editorial enlaza aquí: se abre sola al llegar
  useEffect(() => {
    const abrir = () => setOpen(true);
    if (window.location.hash === '#trayectoria') abrir();
    window.addEventListener('abrir-trayectoria', abrir);
    return () => window.removeEventListener('abrir-trayectoria', abrir);
  }, []);

  return (
    <div id="trayectoria" className={s.bloque}>
      <h3 className={s.encabezado}>
        <button
          type="button"
          className={`serif-delicate ${s.titulo}`}
          aria-expanded={open}
          aria-controls="trayectoria-detalle"
          onClick={() => setOpen((v) => !v)}
        >
          Trayectoria y formación
          <span className={`${s.mas} ${open ? s.menos : ''}`} aria-hidden="true" />
        </button>
      </h3>
      <Fold id="trayectoria-detalle" open={open}>
      <div className={s.grilla}>
        <div className={`montserrat-body ${s.semblanza}`}>
          <p>
            Ángela del Carmen Soto Ibáñez, conocida literariamente como Carmen Ibáñez, es escritora, empresaria chilena y fundadora de Carmen Ibáñez Editorial, sello editorial independiente.
          </p>
          <p>
            Desde su adolescencia manifestó interés por el teatro y la escritura de libretos. A los 22 años realizó estudios teatrales en la Escuela de Teatro de Patricio Achurra, complementando posteriormente su formación con cursos de escritura y creación literaria.
          </p>
          <p>Es socia cofundadora de la empresa tecnológica ENACOM Chile.</p>
          <p>
            En 2026 publicó <em>Giselle</em>, su primera novela psicológica inspirada en hechos reales. Actualmente trabaja en su segunda novela, <em>Antonia</em>.
          </p>
          <p>
            Su interés literario se centra en la psicología humana, especialmente en el universo femenino, sus contradicciones, libertades y experiencias frente a los convencionalismos sociales.
          </p>
          <p>Es esposa, madre, abuela y apasionada por el running.</p>
        </div>

        <div className="montserrat-body">
          <h4 className={`serif-delicate ${s.subtitulo}`}>Formación artística y literaria</h4>
          <ul className={s.lista}>
            <li>
              <strong>Escuela de Teatro de Patricio Achurra</strong>
              <span>Estudios teatrales</span>
            </li>
            <li>
              <strong>Cursiva — Penguin Random House Grupo Editorial, España</strong>
              <span>El oficio de escribir (2024)</span>
              <span>Creación literaria: donde nacen las historias (2024)</span>
            </li>
          </ul>

          <h4 className={`serif-delicate ${s.subtitulo}`}>Trayectoria profesional y literaria</h4>
          <ul className={s.lista}>
            <li>Socia cofundadora de ENACOM Chile</li>
            <li>Experiencia en marketing y comunicación digital</li>
            <li>Fundadora de Carmen Ibáñez Editorial (2026)</li>
            <li>
              Autora de la novela <em>Giselle</em> (2026)
            </li>
            <li>
              Autora de <em>Antonia</em>, novela actualmente en desarrollo
            </li>
          </ul>
        </div>
      </div>
      </Fold>
    </div>
  );
}
