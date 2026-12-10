export const CATEGORIAS = ["Todos", "Res", "Cerdo", "Pollo", "Embutidos", "Combos"] as const;

export type Categoria = (typeof CATEGORIAS)[number];

/** Accepts category links case-insensitively and falls back to the full catalogue. */
export function normalizarCategoria(valor: string): Categoria {
  const buscada = valor.trim().toLocaleLowerCase("es");
  return CATEGORIAS.find((categoria) => categoria.toLocaleLowerCase("es") === buscada) ?? "Todos";
}
