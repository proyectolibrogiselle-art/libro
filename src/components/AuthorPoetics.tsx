'use client';

import React, { useState } from 'react';
import { ArrowRightIcon } from '@/components/Icons';

interface PoeticAxis {
  num: string;
  title: string;
  lead: string;
  paragraphs: string[];
}

const AUTHOR_AXES: PoeticAxis[] = [
  {
    num: 'I',
    title: 'Narrativa psicológica',
    lead: 'Creo que cada personaje se construye con verdad y con identidad.',
    paragraphs: [
      'Como seres humanos somos complejos, y me resulta difícil crear un personaje sin tratar de comprender el porqué de sus actos, independientemente de que estos me parezcan moralmente cuestionables.',
      'Creo que el solo acto de crear, sea lo que sea, implica transmitir parte de nuestras propias experiencias. Sin embargo, es importante diferenciar las experiencias vividas por el autor de la construcción psicológica de un personaje, que debe adquirir su propia identidad y distanciarse de quien lo crea.',
      'Por lo tanto, las decisiones de mis personajes son consecuencia de sus propias historias. Creo que los personajes deben estar llenos de contradicciones. Y si eso los vuelve cuestionables o incluso despreciables, entonces hablamos de personajes reales, en el sentido más humano de la palabra.',
      'Un personaje difícil suele ser más atractivo porque en él siempre encontraremos algo de nosotros mismos.',
    ],
  },
  {
    num: 'II',
    title: 'Ficción y realidad',
    lead: 'Cuando escribí «Giselle», una novela inspirada en hechos reales, me limité a relatar acontecimientos que escuché, que alguien me contó.',
    paragraphs: [
      'Sin embargo, cuando me interno en el mundo de los personajes y en su psique, me desmarco de esos acontecimientos y exploro su interior desde mi creatividad, otorgándoles una identidad propia.',
      'Eso me da la libertad de desarrollar cada personaje sin cuestionarme si su mundo interior corresponde al de la persona real que lo inspiró. Al tratarse de una novela inspirada en hechos reales, procuré ajustarme lo más posible al contexto histórico en el que sucedieron los acontecimientos.',
      'La época también le otorga a la historia una connotación diferente y una mayor relevancia, ya que las mujeres de «Giselle» no se ajustaban a las normas sociales de su tiempo.',
      'Cuando escribo una historia de ficción, creo que la inspiración nace de una mezcla de factores, pero principalmente de mi imaginación. Y cuando esa idea toma forma, me interno en el mundo psicológico de cada personaje para explorar y comprender su comportamiento.',
    ],
  },
  {
    num: 'III',
    title: 'Dilemas humanos',
    lead: 'Creo que los dilemas humanos que enfrentamos a lo largo de nuestra vida obedecen a tres factores: el deseo, la moral y aquello que la sociedad acepta.',
    paragraphs: [
      'La moral es un constructo social que nos acompaña y nos define a medida que vamos desarrollando nuestro propio criterio. La familia, la cultura y la sociedad van moldeando nuestra manera de pensar y de actuar.',
      'Por lo tanto, considero que nuestra libertad siempre está sujeta a la moral colectiva, incluso por encima de la propia.',
      'Es una especie de efecto dominó. Al ejercer nuestra libertad podemos condicionar la libertad de otros y, a su vez, las decisiones de otros pueden condicionar la nuestra. Nuestros actos no son aislados; forman parte de una cadena de acciones y consecuencias.',
    ],
  },
];

/**
 * Muestra los 3 ejes literarios reales de Carmen Ibáñez (I, II y III)
 * con vista sintética por defecto y despliegue limpio del texto completo al hacer clic.
 */
export default function AuthorPoetics() {
  const [openNum, setOpenNum] = useState<string | null>(null);

  return (
    <div style={{ borderTop: '1px solid var(--rule-light)' }}>
      {AUTHOR_AXES.map((axis) => {
        const isOpen = openNum === axis.num;
        return (
          <div
            key={axis.num}
            style={{
              display: 'grid',
              gridTemplateColumns: '36px minmax(0, 1fr)',
              gap: '14px',
              padding: '20px 0',
              borderBottom: '1px solid var(--rule-light)',
              alignItems: 'baseline',
            }}
          >
            <span className="folio-kicker" style={{ color: 'var(--accent-copper-deep)' }}>
              {axis.num}
            </span>
            <div>
              <h3
                className="serif-delicate"
                style={{
                  fontSize: '1.38rem',
                  fontWeight: 600,
                  color: '#171513',
                  marginBottom: '6px',
                }}
              >
                {axis.title}
              </h3>

              <p
                className="montserrat-body"
                style={{
                  fontSize: 'var(--fs-body-sm)',
                  lineHeight: 1.72,
                  color: '#4D453D',
                  margin: 0,
                }}
              >
                {axis.lead}
              </p>

              {isOpen && (
                <div
                  style={{
                    marginTop: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    paddingLeft: '14px',
                    borderLeft: '1px solid rgba(140, 101, 46, 0.3)',
                  }}
                >
                  {axis.paragraphs.map((p, idx) => (
                    <p
                      key={idx}
                      className="montserrat-body"
                      style={{
                        fontSize: 'var(--fs-body-sm)',
                        lineHeight: 1.72,
                        color: '#4D453D',
                        margin: 0,
                      }}
                    >
                      {p}
                    </p>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setOpenNum(isOpen ? null : axis.num)}
                aria-expanded={isOpen}
                className="folio-kicker"
                style={{
                  marginTop: '10px',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'var(--accent-copper-deep)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.68rem',
                }}
              >
                <span>{isOpen ? 'Contraer reflexión' : 'Leer completo'}</span>
                <ArrowRightIcon
                  size={12}
                  style={{
                    transform: isOpen ? 'rotate(-90deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s ease',
                  }}
                />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
