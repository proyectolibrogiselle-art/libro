'use client';

import React, { useEffect, useState } from 'react';
import AuthorTrajectory from '@/components/AuthorTrajectory';
import ContactForm from '@/components/ContactForm';
import EditorialReveal from '@/components/EditorialReveal';
import Fold from '@/components/Fold';
import { ArrowRightIcon } from '@/components/Icons';
import { LINEAS_EDITORIALES, type LineaEditorial } from '@/lib/editorial';
import s from './EditorialHouse.module.css';

/** Lleva la vista a un elemento recién desplegado, cuando ya tiene su altura final. */
function irA(id: string) {
  window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 600);
}

/** Carmen Ibáñez Editorial: cada bloque se entiende sin tocar nada; solo el propósito completo y el formulario se despliegan. */
export default function EditorialHouse() {
  const [proposito, setProposito] = useState(false);
  const [trayectoria, setTrayectoria] = useState(false);
  const [formulario, setFormulario] = useState(false);
  const [linea, setLinea] = useState<LineaEditorial | ''>('');

  const abrirFormulario = (l: LineaEditorial | '' = '') => {
    if (l) setLinea(l);
    setFormulario(true);
    irA('editorial-escribir');
  };

  // Un enlace directo a #trayectoria la muestra ya abierta
  useEffect(() => {
    if (window.location.hash === '#trayectoria') {
      setTrayectoria(true);
      irA('trayectoria');
    }
  }, []);

  return (
    <section id="editorial" data-cinema-section="true" data-cinema-exit="none" aria-labelledby="editorial-lema" className={`editorial-band-dark ${s.banda}`}>
      <div className={s.velo} data-velo="true" aria-hidden="true" />
      {/* Ancla antigua, para no romper enlaces ya compartidos */}
      <span id="sello-literario" aria-hidden="true" />

      {/* 1. Qué es */}
      <div className={`${s.ancho} ${s.portada}`}>
        <img src="/images/editorial/logo-editorial-oscuro.svg" alt="Carmen Ibáñez Editorial" className={s.logo} width={997} height={810} />
        <EditorialReveal className={s.presentacion}>
          <h2 id="editorial-lema" className={`serif-delicate ${s.lema}`}>
            Siéntete libre de <em>crear y creer</em>
          </h2>
          <p className={s.bajada}>Una editorial para las mujeres que tienen historias que contar.</p>
          <div className={s.acciones}>
            <button type="button" className="btn-copper" onClick={() => abrirFormulario()}>
              Cuéntanos tu historia
            </button>
            <button type="button" className={s.enlace} aria-expanded={proposito} aria-controls="editorial-proposito" onClick={() => setProposito((v) => !v)}>
              Por qué nace esta editorial <span className={`${s.mas} ${proposito ? s.menos : ''}`} aria-hidden="true" />
            </button>
          </div>
        </EditorialReveal>
      </div>

      <div className={s.ancho}>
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
      </div>

      {/* 2. Qué publica: dos líneas en una misma escena (cada imagen es una mitad) */}
      <div className={s.lineas}>
        <div className={`${s.penumbra} ${s.barrido}`} aria-hidden="true"><i data-penumbra="escena" /></div>
        <article className={s.linea}>
          <img
            className={s.escena}
            src="/images/editorial/escena-publicar.webp"
            alt="Ejemplares de la novela Giselle sobre una mesa de madera"
            width={1440}
            height={800}
            loading="lazy"
          />
          <div className={s.texto}>
            <h3 className={`serif-delicate ${s.lineaTitulo}`}>{LINEAS_EDITORIALES[0]}</h3>
            <p className={`serif-delicate ${s.promesa}`}>Tu libro, para todos los lectores.</p>
            <p className={s.detalle}>Novelas, cuentos, poesía y autobiografías de mujeres que deseen compartir sus obras con el público.</p>
            <button type="button" className={s.enlace} onClick={() => abrirFormulario(LINEAS_EDITORIALES[0])}>
              Quiero publicar mi obra <ArrowRightIcon size={15} />
            </button>
          </div>
        </article>

        <article className={s.linea}>
          <img
            className={s.escena}
            src="/images/editorial/escena-legado.webp"
            alt="Libros encuadernados en tela burdeos, titulados La historia de mi familia"
            width={1440}
            height={800}
            loading="lazy"
          />
          <div className={s.texto}>
            <h3 className={`serif-delicate ${s.lineaTitulo}`}>{LINEAS_EDITORIALES[1]}</h3>
            <p className={`serif-delicate ${s.promesa}`}>Tus recuerdos en un libro, solo para los tuyos.</p>
            <p className={s.detalle}>
              Publicaciones privadas para mujeres que deseen plasmar sus historias, recuerdos o memorias en libros destinados a sus propias familias, con tirajes personalizados.
            </p>
            <button type="button" className={s.enlace} onClick={() => abrirFormulario(LINEAS_EDITORIALES[1])}>
              Quiero dejar mi legado <ArrowRightIcon size={15} />
            </button>
          </div>
        </article>
      </div>

      {/* 3. Quién está detrás */}
      <div className={`${s.pliego} ${s.fundadora}`}>
        <div className={s.foto}>
          <img data-deriva="4" src="/images/editorial/firma.webp" alt="Carmen Ibáñez firma un ejemplar en el lanzamiento de Giselle" width={1290} height={1322} loading="lazy" />
          <div className={`${s.penumbra}`} aria-hidden="true"><i data-penumbra="foto" /></div>
        </div>
        <EditorialReveal className={s.lado}>
          <h3 className={`serif-delicate ${s.titulo}`}>
            Carmen Ibáñez, <em>la fundadora</em>
          </h3>
          <div className={s.detalle}>
            <p>Escritora, empresaria y fundadora de Carmen Ibáñez Editorial.</p>
            <p>
              Cuenta con formación teatral en la Escuela de Teatro de Patricio Achurra y formación literaria en Cursiva, escuela de Penguin Random House Grupo Editorial.
            </p>
            <p>
              Autora de la novela psicológica <em>Giselle</em>, desarrolla su proyecto editorial con el propósito de dar voz a las mujeres y acompañarlas en la materialización de sus historias.
            </p>
          </div>
          <button type="button" className={s.enlace} aria-expanded={trayectoria} aria-controls="trayectoria-detalle" onClick={() => setTrayectoria((v) => !v)}>
            Trayectoria y formación <span className={`${s.mas} ${trayectoria ? s.menos : ''}`} aria-hidden="true" />
          </button>
        </EditorialReveal>
      </div>

      <div id="trayectoria" className={`${s.ancho} ${s.ancla}`}>
        <Fold id="trayectoria-detalle" open={trayectoria}>
          <AuthorTrajectory />
        </Fold>
      </div>

      {/* 4. Cómo empezar */}
      <div id="cuentanos-tu-historia" className={`${s.pliego} ${s.invitacion}`}>
        <EditorialReveal className={s.lado}>
          <h3 className={`serif-delicate ${s.titulo}`}>
            Cuéntanos <em>tu historia</em>
          </h3>
          <p className={`serif-delicate ${s.cita}`}>No necesitas ser escritora para comenzar a escribir.</p>
          <button type="button" className="btn-copper" aria-expanded={formulario} aria-controls="editorial-formulario" onClick={() => abrirFormulario()}>
            Escribir a la editorial
          </button>
        </EditorialReveal>
        <div className={s.foto}>
          <img data-deriva="4" src="/images/editorial/dedicatoria.webp" alt="Manos de Carmen Ibáñez escribiendo una dedicatoria" width={1170} height={875} loading="lazy" />
          <div className={`${s.penumbra} ${s.espejo}`} aria-hidden="true"><i data-penumbra="foto" /></div>
        </div>
      </div>

      <div id="editorial-escribir" className={`${s.ancho} ${s.ancla}`}>
        <Fold id="editorial-formulario" open={formulario}>
          <div className={s.formulario}>{formulario && <ContactForm variant="editorial" linea={linea} onLineaChange={setLinea} />}</div>
        </Fold>
      </div>
    </section>
  );
}
