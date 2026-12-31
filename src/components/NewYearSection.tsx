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
        <div className={s.retrato}>
          <img
            src="/images/ano-nuevo-2027.webp"
            width={936}
            height={860}
            loading="lazy"
            decoding="async"
            alt="Retrato en blanco y negro de Carmen Ibáñez, recostada sobre una mesa junto a una copa"
          />
        </div>
        <EditorialReveal className={s.texto}>
          <h2 id="ano-nuevo-title" className={`serif-delicate ${s.titulo}`}>
            <span className={s.ano}>2027</span>
            <span className={s.frase}>
              Giselle fue solo el comienzo. <em>Un nuevo capítulo nos espera.</em>
            </span>
          </h2>
          <p className={`serif-delicate ${s.saludo}`}>¡Feliz Año Nuevo!</p>
          <AddToCartButton variant="copper" prefix="Leer «Giselle»" />
        </EditorialReveal>
        <img
          className={s.afiche}
          src="/images/ano-nuevo-giselle.webp"
          width={1122}
          height={1402}
          loading="lazy"
          decoding="async"
          alt="Afiche: Carmen Ibáñez con su novela «Giselle». «2027. Un nuevo capítulo comienza. ¡Feliz Año Nuevo!»"
        />
      </div>
    </section>
  );
}
