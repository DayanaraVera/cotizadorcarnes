export type Item = {
  id: string;
  nombre: string;
  categoria: string;
  unidad: string;
  precio_unitario: number;
};

export type Linea = { item: Item; cantidad: number; subtotal: number };

export const redondear = (n: number) => Math.round(n * 100) / 100;

/** Builds quote lines from quantities; ignores zero, negative or unknown items. */
export function calcularCotizacion(items: Item[], cantidades: Record<string, number>) {
  const lineas: Linea[] = [];
  for (const item of items) {
    const cantidad = cantidades[item.id] ?? 0;
    if (!(cantidad > 0)) continue;
    lineas.push({ item, cantidad, subtotal: redondear(cantidad * Number(item.precio_unitario)) });
  }
  const total = redondear(lineas.reduce((s, l) => s + l.subtotal, 0));
  return { lineas, total };
}

export const formatoPrecio = (n: number) =>
  new Intl.NumberFormat("es", { style: "currency", currency: "USD" }).format(n);
