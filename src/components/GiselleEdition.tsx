import React from 'react';
import { Book } from '@/types/book';
import { getBookPurchaseInfo } from '@/lib/purchase';
import AddToCartButton from '@/components/AddToCartButton';
import PriceText from '@/components/PriceText';
import ChristmasPriceNote from '@/components/ChristmasPriceNote';

const FICHA = [
  ['Edición', 'Primera · 2026'],
  ['Formato', 'Impreso, con solapas'],
  ['Género', 'Novela psicológica'],
  ['Origen', 'Santiago, Chile'],
];

/** Segunda parte de «02 / Publicaciones»: después de hojear el libro, de qué trata y cómo comprarlo. */
export default function GiselleEdition({ book }: { book: Book }) {
  return (
    <div className="giselle-edition">
      <div className="giselle-edition-story">
        <h3>De qué trata</h3>
        {book.hero_quote && <p className="giselle-edition-quote">«{book.hero_quote}»</p>}
        {book.synopsis.split(/\n+/).filter(Boolean).map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
      </div>

      <aside className="giselle-edition-card" aria-label="Edición impresa de Giselle">
        <span id="comprar-giselle" className="giselle-edition-anchor" />
        <h3>Edición impresa</h3>
        <p className="giselle-edition-price"><PriceText /></p>
        <ChristmasPriceNote tone="dark" size="full" className="christmas-note-spaced" />
        <AddToCartButton variant="copper" prefix="Comprar ejemplar" />
        <p className="giselle-edition-help">{getBookPurchaseInfo(book.title).helperText}</p>
        <dl>
          {FICHA.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </aside>
    </div>
  );
}
