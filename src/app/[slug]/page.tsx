export { default, generateMetadata } from '@/app/subdomains/[slug]/page';

// Debe declararse aquí (Next no lee re-exports). Mantiene precio/textos por fecha al día.
export const revalidate = 60;

