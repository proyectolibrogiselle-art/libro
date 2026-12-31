import AddToCartButton from '@/components/AddToCartButton';
import EditorialReveal from '@/components/EditorialReveal';
import { isNewYearSeason } from '@/lib/shop-config';
import s from './NewYearSection.module.css';

/** Saludo de Año Nuevo de la autora. Se retira solo al terminar enero de 2027 (hora de Chile). */
export default function NewYearSection() {
  if (!isNewYearSeason()) return null;

  return (
    <section id="ano-nuevo" aria-labelledby="ano-nuevo-title" data-cinema-section="true" className={s.banda}>
      <div className={s.ancho}>
        <h2 id="ano-nuevo-title" className="sr-only">
          2027: un nuevo capítulo comienza. ¡Feliz Año Nuevo!
        </h2>
        <EditorialReveal>
          <div className={s.afiches}>
            <img
              className={s.retrato}
              src="/images/ano-nuevo-retrato.webp"
              width={936}
              height={1600}
              loading="lazy"
              decoding="async"
              alt="Retrato en blanco y negro de Carmen Ibáñez con una copa. Texto: «2027. Giselle fue solo el comienzo. Un nuevo capítulo nos espera. ¡Feliz Año Nuevo!»."
            />
            <img
              className={s.libro}
              src="/images/ano-nuevo-giselle.webp"
              width={1122}
              height={1402}
              loading="lazy"
              decoding="async"
              alt="Carmen Ibáñez sonríe con su novela «Giselle» en la mano. Texto: «2027. Un nuevo capítulo comienza. ¡Feliz Año Nuevo!»."
            />
          </div>
        </EditorialReveal>
        <div className={s.accion}>
          <AddToCartButton variant="copper" prefix="Empieza el año con «Giselle»" />
        </div>
      </div>
    </section>
  );
}
