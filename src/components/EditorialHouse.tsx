'use client';

import React, { useState } from 'react';
import ContactForm from '@/components/ContactForm';
import EditorialReveal from '@/components/EditorialReveal';
import Fold from '@/components/Fold';
import { ArrowRightIcon } from '@/components/Icons';
import { LINEAS_EDITORIALES, type LineaEditorial } from '@/lib/editorial';
import s from './EditorialHouse.module.css';

type Panel = 'literarias' | 'legados' | 'fundadora';

/** Lleva la vista a un elemento recién desplegado, cuando ya tiene su altura final. */
function irA(id: string) {
  window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 600);
}

/** Carmen Ibáñez Editorial: portada breve; propósito, líneas, fundadora y formulario se abren con un clic. */
export default function EditorialHouse() {
  const [proposito, setProposito] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [formulario, setFormulario] = useState(false);
  const [linea, setLinea] = useState<LineaEditorial | ''>('');

  const abrirFormulario = (l: LineaEditorial | '' = '') => {
    if (l) setLinea(l);
    setFormulario(true);
    irA('cuentanos-tu-historia');
  };

  const verTrayectoria = () => {
    window.dispatchEvent(new Event('abrir-trayectoria'));
    irA('trayectoria');
  };

  const paneles: { id: Panel; titulo: string; imagen: string; alt: string; contenido: React.ReactNode }[] = [
    {
      id: 'literarias',
      titulo: LINEAS_EDITORIALES[0],
      imagen: '/images/editorial/publicaciones-literarias.webp',
      alt: 'Ejemplares de la novela Giselle',
      contenido: (
        <>
          <p>Novelas, cuentos, poesía y autobiografías de mujeres que deseen compartir sus obras con el público.</p>
          <button type="button" className={s.enlace} onClick={() => abrirFormulario(LINEAS_EDITORIALES[0])}>
            Cuéntanos tu historia <ArrowRightIcon size={15} />
          </button>
        </>
      ),
    },
    {
      id: 'legados',
      titulo: LINEAS_EDITORIALES[1],
      imagen: '/images/editorial/legados-familiares.webp',
      alt: 'Manos de Carmen Ibáñez escribiendo una dedicatoria',
      contenido: (
        <>
          <p>
            Publicaciones privadas para mujeres que deseen plasmar sus historias, recuerdos o memorias en libros destinados a sus propias familias, con tirajes personalizados.
          </p>
          <button type="button" className={s.enlace} onClick={() => abrirFormulario(LINEAS_EDITORIALES[1])}>
            Cuéntanos tu historia <ArrowRightIcon size={15} />
          </button>
        </>
      ),
    },
    {
      id: 'fundadora',
      titulo: 'La fundadora',
      imagen: '/images/editorial/fundadora.webp',
      alt: 'Carmen Ibáñez firmando ejemplares',
      contenido: (
        <>
          <p>
            <strong>Carmen Ibáñez.</strong> Escritora, empresaria y fundadora de Carmen Ibáñez Editorial.
          </p>
          <p>
            Cuenta con formación teatral en la Escuela de Teatro de Patricio Achurra y formación literaria en Cursiva, escuela de Penguin Random House Grupo Editorial.
          </p>
          <p>
            Autora de la novela psicológica <em>Giselle</em>, desarrolla su proyecto editorial con el propósito de dar voz a las mujeres y acompañarlas en la materialización de sus historias.
          </p>
          <button type="button" className={s.enlace} onClick={verTrayectoria}>
            Conoce mi trayectoria y formación <ArrowRightIcon size={15} />
          </button>
        </>
      ),
    },
  ];

  return (
    <section id="editorial" data-cinema-section="true" aria-labelledby="editorial-lema" className={`editorial-band-dark ${s.banda}`}>
      {/* Ancla antigua, para no romper enlaces ya compartidos */}
      <span id="sello-literario" aria-hidden="true" />

      <div className={s.ancho}>
        <EditorialReveal>
          <div className={s.portada}>
            <img src="/images/editorial/logo-editorial-oscuro.svg" alt="Carmen Ibáñez Editorial" className={s.logo} width={997} height={810} />
            <h2 id="editorial-lema" className={`serif-delicate ${s.lema}`}>
              Siéntete libre de <em>crear y creer</em>
            </h2>
            <div className={s.acciones}>
              <button type="button" className="btn-copper" onClick={() => abrirFormulario()}>
                Cuéntanos tu historia
              </button>
              <button
                type="button"
                className={s.enlace}
                aria-expanded={proposito}
                aria-controls="editorial-proposito"
                onClick={() => setProposito((v) => !v)}
              >
                {proposito ? 'Cerrar' : 'Por qué nace esta editorial'} <span className={`${s.mas} ${proposito ? s.menos : ''}`} aria-hidden="true" />
              </button>
            </div>
          </div>
        </EditorialReveal>

        <Fold id="editorial-proposito" open={proposito}>
          <div className={`montserrat-body ${s.proposito}`}>
            <p>La idea de crear mi propia editorial nace de la necesidad de dar voz a las mujeres que tienen historias que contar, desde una narrativa sincera, libre y sin etiquetas.</p>
            <p>Mujeres que encuentren en los poemas, los cuentos, las autobiografías o las novelas una manera de expresar tantas cosas que nunca contaron o que, quizás, dijeron a viva voz, pero nadie escuchó.</p>
            <p>Quiero que se sientan libres de dejar volar su imaginación y narrar su propia verdad.</p>
            <p>A las mujeres de todas las edades que deseen comenzar a escribir sus historias, bajo su propio nombre o un seudónimo, las invito a creer en sí mismas y a descubrir, casi como una epifanía, un talento que quizás permaneció oculto durante años.</p>
            <p>No todas las historias necesitan llegar a miles de lectores. Algunas tienen un propósito mucho más íntimo: permanecer en la memoria de una familia.</p>
            <p>Quiero abrir también un espacio para aquellas mujeres que sueñan con escribir un libro destinado a sus hijos, nietos y futuras generaciones. Mujeres que deseen plasmar sus vivencias, recuerdos o historias personales en una edición privada, con la posibilidad de crear unos cuantos ejemplares para compartir con sus seres queridos y dejar un legado que perdure más allá de su propia existencia.</p>
            <p>Porque no todas las historias necesitan trascender fronteras; algunas solo necesitan trascender generaciones.</p>
            <p>Mi propósito es construir una editorial que acompañe a las mujeres en su proceso creativo, desde las primeras palabras de un manuscrito hasta la materialización de su propio libro, respetando la esencia, la identidad y las aspiraciones de cada autora.</p>
            <p>No necesitas ser escritora para comenzar a escribir, ni tener miles de lectores para que tu historia merezca convertirse en un libro.</p>
            <p>Las invito a vencer sus temores, a confiar en sus capacidades y a descubrir que nunca es tarde para comenzar. Que la edad no sea un impedimento, que los prejuicios no silencien sus palabras y que ninguna etiqueta limite su creatividad.</p>
            <p>En mi editorial, Carmen Ibáñez, siéntete libre de crear y creer.</p>
            <p>
              <strong>Carmen Ibáñez</strong>
              <br />
              Fundadora de Carmen Ibáñez Editorial
            </p>
          </div>
        </Fold>

        <div className={s.triptico}>
          {paneles.map((p) => {
            const abierto = panel === p.id;
            return (
              <article key={p.id} className={`${s.pieza} ${abierto ? s.activa : ''}`}>
                <h3 className={s.piezaTitulo}>
                  <button
                    type="button"
                    className={s.piezaBoton}
                    aria-expanded={abierto}
                    aria-controls={`editorial-${p.id}`}
                    onClick={() => setPanel(abierto ? null : p.id)}
                  >
                    <span className={s.marco}>
                      <img src={p.imagen} alt={p.alt} loading="lazy" />
                    </span>
                    <span className={`serif-delicate ${s.rotulo}`}>
                      {p.titulo}
                      <span className={`${s.mas} ${abierto ? s.menos : ''}`} aria-hidden="true" />
                    </span>
                  </button>
                </h3>
                <Fold id={`editorial-${p.id}`} open={abierto}>
                  <div className={`montserrat-body ${s.detalle}`}>{p.contenido}</div>
                </Fold>
              </article>
            );
          })}
        </div>

        <div id="cuentanos-tu-historia" className={s.ancla}>
          <Fold id="editorial-formulario" open={formulario}>
            <div className={s.formulario}>
              <h3 className={`serif-delicate ${s.formularioTitulo}`}>
                Cuéntanos <em>tu historia</em>
              </h3>
              {formulario && <ContactForm variant="editorial" linea={linea} onLineaChange={setLinea} />}
            </div>
          </Fold>
        </div>
      </div>
    </section>
  );
}
