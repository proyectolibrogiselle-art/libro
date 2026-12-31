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

/** Carmen Ibáñez Editorial: retrato y lema; los libros son las dos líneas. Los textos y el formulario se abren con un clic. */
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

  const alternar = (id: Panel) => setPanel((p) => (p === id ? null : id));

  const lineas: { id: Panel; linea: LineaEditorial; libro: React.ReactNode; texto: string }[] = [
    {
      id: 'literarias',
      linea: LINEAS_EDITORIALES[0],
      libro: (
        <span className={`${s.libro} ${s.haciaDerecha}`}>
          <img src="/images/editorial/libro-giselle.webp" alt="Portada de la novela Giselle" width={640} height={1019} loading="lazy" />
          <span className={s.hojas} />
        </span>
      ),
      texto: 'Novelas, cuentos, poesía y autobiografías de mujeres que deseen compartir sus obras con el público.',
    },
    {
      id: 'legados',
      linea: LINEAS_EDITORIALES[1],
      libro: (
        <span className={`${s.libro} ${s.haciaIzquierda}`} role="img" aria-label="Libro encuadernado en tela con el monograma de la editorial en dorado">
          <span className={s.tela}>
            <span className={s.monograma} />
          </span>
          <span className={s.lomo} />
        </span>
      ),
      texto:
        'Publicaciones privadas para mujeres que deseen plasmar sus historias, recuerdos o memorias en libros destinados a sus propias familias, con tirajes personalizados.',
    },
  ];

  return (
    <section id="editorial" data-cinema-section="true" aria-labelledby="editorial-lema" className={`editorial-band-dark ${s.banda}`}>
      {/* Ancla antigua, para no romper enlaces ya compartidos */}
      <span id="sello-literario" aria-hidden="true" />

      <div className={s.ancho}>
        <div className={s.portada}>
          <div className={s.retrato}>
            <img src="/images/editorial/retrato.webp" alt="Retrato en blanco y negro de Carmen Ibáñez" width={690} height={880} loading="lazy" />
          </div>
          <EditorialReveal className={s.presentacion}>
            <img src="/images/editorial/logo-editorial-oscuro.svg" alt="Carmen Ibáñez Editorial" className={s.logo} width={997} height={810} />
            <h2 id="editorial-lema" className={`serif-delicate ${s.lema}`}>
              Siéntete libre de <em>crear y creer</em>
            </h2>
            <button type="button" className="btn-copper" onClick={() => abrirFormulario()}>
              Cuéntanos tu historia
            </button>
            <div className={s.enlaces}>
              <button type="button" className={s.enlace} aria-expanded={proposito} aria-controls="editorial-proposito" onClick={() => setProposito((v) => !v)}>
                Por qué nace esta editorial <span className={`${s.mas} ${proposito ? s.menos : ''}`} aria-hidden="true" />
              </button>
              <button type="button" className={s.enlace} aria-expanded={panel === 'fundadora'} aria-controls="editorial-fundadora" onClick={() => alternar('fundadora')}>
                La fundadora <span className={`${s.mas} ${panel === 'fundadora' ? s.menos : ''}`} aria-hidden="true" />
              </button>
            </div>
          </EditorialReveal>
        </div>

        <Fold id="editorial-fundadora" open={panel === 'fundadora'}>
          <div className={s.fundadora}>
            <img src="/images/editorial/fundadora.webp" alt="Carmen Ibáñez firmando ejemplares" width={880} height={1100} loading="lazy" />
            <div className={`montserrat-body ${s.detalle}`}>
              <h3 className={`serif-delicate ${s.fundadoraNombre}`}>Carmen Ibáñez</h3>
              <p>Escritora, empresaria y fundadora de Carmen Ibáñez Editorial.</p>
              <p>
                Cuenta con formación teatral en la Escuela de Teatro de Patricio Achurra y formación literaria en Cursiva, escuela de Penguin Random House Grupo Editorial.
              </p>
              <p>
                Autora de la novela psicológica <em>Giselle</em>, desarrolla su proyecto editorial con el propósito de dar voz a las mujeres y acompañarlas en la materialización de sus historias.
              </p>
              <button type="button" className={s.enlace} onClick={verTrayectoria}>
                Conoce mi trayectoria y formación <ArrowRightIcon size={15} />
              </button>
            </div>
          </div>
        </Fold>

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

        <div className={s.lineas}>
          {lineas.map((l) => {
            const abierto = panel === l.id;
            return (
              <article key={l.id} className={s.linea}>
                <h3 className={s.lineaTitulo}>
                  <button type="button" className={s.lineaBoton} aria-expanded={abierto} aria-controls={`editorial-${l.id}`} onClick={() => alternar(l.id)}>
                    <span className={s.vitrina}>{l.libro}</span>
                    <span className={`serif-delicate ${s.rotulo}`}>
                      {l.linea}
                      <span className={`${s.mas} ${abierto ? s.menos : ''}`} aria-hidden="true" />
                    </span>
                  </button>
                </h3>
                <Fold id={`editorial-${l.id}`} open={abierto}>
                  <div className={`montserrat-body ${s.detalle} ${s.detalleLinea}`}>
                    <p>{l.texto}</p>
                    <button type="button" className={s.enlace} onClick={() => abrirFormulario(l.linea)}>
                      Cuéntanos tu historia <ArrowRightIcon size={15} />
                    </button>
                  </div>
                </Fold>
              </article>
            );
          })}
        </div>

        <div id="cuentanos-tu-historia" className={s.ancla}>
          <Fold id="editorial-formulario" open={formulario}>
            <div className={s.formulario}>
              <div className={s.invitacion}>
                <h3 className={`serif-delicate ${s.formularioTitulo}`}>
                  Cuéntanos <em>tu historia</em>
                </h3>
                <img src="/images/editorial/legados-familiares.webp" alt="Manos de Carmen Ibáñez escribiendo una dedicatoria" width={880} height={1100} loading="lazy" />
              </div>
              {formulario && <ContactForm variant="editorial" linea={linea} onLineaChange={setLinea} />}
            </div>
          </Fold>
        </div>
      </div>
    </section>
  );
}
