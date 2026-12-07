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

/** Business WhatsApp number (digits only, with country code). Edit here. */
export const WHATSAPP_NEGOCIO = "593999999999";

export const esPeso = (unidad: string) => unidad === "kg" || unidad === "lb";

/** Weight units allow decimals (0.01 precision); packages and combos are whole numbers. */
export function normalizarCantidad(unidad: string, valor: number) {
  if (!Number.isFinite(valor) || valor <= 0) return 0;
  return esPeso(unidad) ? Math.round(valor * 100) / 100 : Math.round(valor);
}

export function mensajeWhatsApp(p: {
  numero: string;
  cliente: string;
  contacto?: string;
  entrega: string;
  lineas: Linea[];
  total: number;
}) {
  const filas = p.lineas.map(
    (l) => `• ${l.cantidad} ${l.item.unidad} × ${l.item.nombre} — ${formatoPrecio(l.subtotal)}`,
  );
  return [
    `*Cotización ${p.numero}*`,
    `Cliente: ${p.cliente}`,
    ...(p.contacto ? [`Contacto: ${p.contacto}`] : []),
    `Entrega: ${p.entrega}`,
    "",
    ...filas,
    "",
    `*Total: ${formatoPrecio(p.total)}*`,
  ].join("\n");
}
