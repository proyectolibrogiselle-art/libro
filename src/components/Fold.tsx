'use client';

import React, { useEffect, useRef } from 'react';
import s from './Fold.module.css';

/** Contenido plegable con apertura suave. Cerrado queda fuera del teclado y de los lectores de pantalla. */
export default function Fold({ id, open, children }: { id: string; open: boolean; children: React.ReactNode }) {
  const primera = useRef(true);

  // Avisa a las animaciones de scroll cuando termina de cambiar la altura
  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    const t = window.setTimeout(() => window.dispatchEvent(new Event('contenido-plegado')), 540);
    return () => window.clearTimeout(t);
  }, [open]);

  return (
    <div id={id} className={`${s.fold} ${open ? s.open : ''}`} inert={!open}>
      <div className={s.inner}>{children}</div>
    </div>
  );
}
