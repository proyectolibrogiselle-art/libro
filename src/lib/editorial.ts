/** Líneas editoriales de Carmen Ibáñez Editorial (compartidas por el formulario y la API). */
export const LINEAS_EDITORIALES = ['Publicaciones literarias', 'Legados familiares'] as const;
export type LineaEditorial = (typeof LINEAS_EDITORIALES)[number];
