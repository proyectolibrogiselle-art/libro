import type { Metadata } from 'next';
import Link from 'next/link';
import { GETNET_MERCHANT_CODE, MERCHANT_LEGAL_NAME } from '@/lib/shop-config';
import { ArrowLeftIcon } from '@/components/Icons';

export const metadata: Metadata = {
  title: 'Términos, Privacidad y Despachos',
  description: 'Condiciones de compra, pagos seguros con Getnet, envíos por pagar vía Starken o Chilexpress y política de privacidad de Carmen Ibáñez SpA.',
};

export default function TerminosPage() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F6F1E8', color: '#171513', padding: '48px 24px 72px' }}>
      <div style={{ maxWidth: '820px', margin: '0 auto' }}>
        <Link
          href="/"
          className="montserrat-body"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--accent-copper-deep)', fontSize: '0.88rem', marginBottom: '24px' }}
        >
          <ArrowLeftIcon size={15} />
          <span>Volver a carmenibanez.cl</span>
        </Link>

        <article
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2D9CA',
            borderRadius: '4px',
            padding: '38px 34px',
            lineHeight: 1.75,
          }}
        >
          <span className="folio-kicker" style={{ color: 'var(--accent-copper-deep)' }}>
            Información legal y comercial
          </span>
          <h1 className="serif-delicate" style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)', margin: '8px 0 22px' }}>
            Términos, Privacidad y Política de Despachos
          </h1>

          <section style={{ marginBottom: '24px' }}>
            <h2 className="serif-delicate" style={{ fontSize: '1.45rem', color: 'var(--accent-copper-deep)', marginBottom: '8px' }}>
              1. Identificación del comercio
            </h2>
            <p className="montserrat-body" style={{ fontSize: '0.94rem', color: '#3E3830' }}>
              Las ventas realizadas a través de <strong>https://carmenibanez.cl</strong> corresponden a{' '}
              <strong>{MERCHANT_LEGAL_NAME}</strong> (código de comercio Getnet {GETNET_MERCHANT_CODE}), con canal oficial de atención en{' '}
              <a href="mailto:contacto@carmenibanez.cl" style={{ color: 'var(--accent-copper-deep)', textDecoration: 'underline' }}>
                contacto@carmenibanez.cl
              </a>
              .
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 className="serif-delicate" style={{ fontSize: '1.45rem', color: 'var(--accent-copper-deep)', marginBottom: '8px' }}>
              2. Medios de pago y seguridad
            </h2>
            <p className="montserrat-body" style={{ fontSize: '0.94rem', color: '#3E3830' }}>
              Los pagos electrónicos se procesan directamente en la plataforma certificada{' '}
              <strong>Getnet Web Checkout (Banco Santander Chile)</strong> mediante tarjetas de débito, crédito o prepago habilitadas.{' '}
              <strong>carmenibanez.cl nunca solicita, procesa ni almacena números de tarjeta ni códigos CVV</strong>.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 className="serif-delicate" style={{ fontSize: '1.45rem', color: 'var(--accent-copper-deep)', marginBottom: '8px' }}>
              3. Despachos por pagar a todo Chile
            </h2>
            <p className="montserrat-body" style={{ fontSize: '0.94rem', color: '#3E3830' }}>
              Todos los ejemplares de <em>Giselle</em> se envían dentro de Chile mediante{' '}
              <strong>Starken o Chilexpress en modalidad “por pagar”</strong>. Esto significa que el comprador paga el valor del libro en el sitio web y abona el costo exacto del traslado directamente al courier al recibir en su domicilio o al retirar en sucursal.
            </p>
            <p className="montserrat-body" style={{ fontSize: '0.94rem', color: '#3E3830' }}>
              También puedes elegir <strong>retiro sin costo</strong> en Los Ilanes 86 B, Oficina 409, Las Condes. Tras confirmar el pago, te escribiremos para coordinar el día y la hora del retiro.
            </p>
            <p className="montserrat-body" style={{ fontSize: '0.94rem', color: '#3E3830' }}>
              Los despachos se preparan dentro de <strong>2 a 4 días hábiles</strong> posteriores a la confirmación del pago. El código de seguimiento se informa al correo registrado en la compra.
            </p>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 className="serif-delicate" style={{ fontSize: '1.45rem', color: 'var(--accent-copper-deep)', marginBottom: '8px' }}>
              4. Cambios y garantía legal
            </h2>
            <p className="montserrat-body" style={{ fontSize: '0.94rem', color: '#3E3830' }}>
              Conforme a la Ley N° 19.496 sobre Protección de los Derechos de los Consumidores en Chile, si el ejemplar presenta fallas de impresión o daños atribuibles al embalaje de origen, puedes solicitar cambio o devolución escribiendo a{' '}
              <strong>contacto@carmenibanez.cl</strong> con tu número de orden dentro de los plazos legales vigentes.
            </p>
          </section>

          <section>
            <h2 className="serif-delicate" style={{ fontSize: '1.45rem', color: 'var(--accent-copper-deep)', marginBottom: '8px' }}>
              5. Política de privacidad
            </h2>
            <p className="montserrat-body" style={{ fontSize: '0.94rem', color: '#3E3830', margin: 0 }}>
              Los datos personales ingresados (nombre, RUT, correo, teléfono y dirección de despacho) se utilizan exclusivamente para emitir comprobantes tributarios, coordinar la entrega de tu ejemplar y validar la transacción con el proveedor de pagos. No cedemos ni comercializamos bases de datos a terceros ajenos a la entrega.
            </p>
            <p className="montserrat-body" style={{ fontSize: '0.94rem', color: '#3E3830', margin: '12px 0 0' }}>
              Lo que nos cuentas en «Cuéntanos tu historia» (nombre, correo, línea editorial y mensaje) se guarda en una lista privada y se usa solo para responderte. Puedes pedir que lo borremos escribiendo a contacto@carmenibanez.cl.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
