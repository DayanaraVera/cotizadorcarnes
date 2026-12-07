import { describe, expect, it } from "vitest";
import { calcularCotizacion } from "@/lib/cotizacion";

const items = [
  { id: "a", nombre: "Lomo", categoria: "Res", unidad: "kg", precio_unitario: 18.5 },
  { id: "b", nombre: "Combo", categoria: "Combos", unidad: "combo", precio_unitario: 42 },
];

describe("calcularCotizacion", () => {
  it("multiplica cantidad por precio y suma el total", () => {
    const r = calcularCotizacion(items, { a: 1.5, b: 2 });
    expect(r.lineas.map((l) => l.subtotal)).toEqual([27.75, 84]);
    expect(r.total).toBe(111.75);
  });
  it("ignora cantidades en cero", () => {
    expect(calcularCotizacion(items, { a: 0 }).lineas).toHaveLength(0);
  });
});

import { normalizarCantidad } from "@/lib/cotizacion";
describe("normalizarCantidad", () => {
  it("permite decimales en kg y lb", () => {
    expect(normalizarCantidad("kg", 1.5)).toBe(1.5);
    expect(normalizarCantidad("lb", 2.5)).toBe(2.5);
  });
  it("usa enteros en paquetes y combos", () => {
    expect(normalizarCantidad("paquete", 1.5)).toBe(2);
    expect(normalizarCantidad("combo", 2.2)).toBe(2);
  });
  it("no acepta negativos", () => {
    expect(normalizarCantidad("kg", -1)).toBe(0);
  });
});
