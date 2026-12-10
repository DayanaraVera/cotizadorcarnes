import { describe, expect, it } from "vitest";
import { CATEGORIAS, normalizarCategoria } from "@/lib/categorias";

describe("normalizarCategoria", () => {
  it.each(["Res", "Cerdo", "Pollo", "Embutidos", "Combos"])(
    "mantiene la categoría %s elegida desde un botón externo",
    (categoria) => {
      expect(normalizarCategoria(categoria)).toBe(categoria);
    },
  );

  it("acepta mayúsculas y minúsculas en los enlaces", () => {
    expect(normalizarCategoria("res")).toBe("Res");
    expect(normalizarCategoria("COMBOS")).toBe("Combos");
  });

  it("muestra todos los productos si la categoría no existe", () => {
    expect(normalizarCategoria("Pescado")).toBe("Todos");
  });

  it("incluye las seis opciones de filtro", () => {
    expect(CATEGORIAS).toEqual(["Todos", "Res", "Cerdo", "Pollo", "Embutidos", "Combos"]);
  });
});
