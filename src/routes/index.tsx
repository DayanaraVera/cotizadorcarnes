import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { z } from "zod";
import { Minus, Plus, Flame, CheckCircle2, Search, Trash2, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  calcularCotizacion, esPeso, formatoPrecio, mensajeWhatsApp, normalizarCantidad, WHATSAPP_NEGOCIO, type Item, type Linea,
} from "@/lib/cotizacion";
import { CATEGORIAS, normalizarCategoria } from "@/lib/categorias";

const cotizadorSearchSchema = z.object({
  categoria: z.string().default("Todos").catch("Todos"),
});

const itemsQuery = queryOptions({
  queryKey: ["items_cotizables"],
  queryFn: async (): Promise<Item[]> => {
    const { data, error } = await supabase
      .from("items_cotizables")
      .select("id,nombre,categoria,unidad,precio_unitario")
      .eq("activo", true)
      .order("categoria")
      .order("nombre");
    if (error) throw new Error("No se pudieron cargar los productos");
    return data.map((d) => ({ ...d, precio_unitario: Number(d.precio_unitario) }));
  },
});

export const Route = createFileRoute("/")({
  validateSearch: cotizadorSearchSchema,
  head: () => ({
    meta: [
      { title: "Cotizador de Carnes — La Brasa" },
      { name: "description", content: "Arma tu pedido de cortes, embutidos y combos parrilleros y recibe tu cotización al instante." },
      { property: "og:title", content: "Cotizador de Carnes — La Brasa" },
      { property: "og:description", content: "Arma tu pedido y cotiza al instante." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(itemsQuery),
  component: Cotizador,
  errorComponent: () => <p className="p-10 text-center">No se pudieron cargar los productos.</p>,
  notFoundComponent: () => <p className="p-10 text-center">No encontrado.</p>,
});

const ENTREGAS = ["Retiro en local", "Envío a domicilio"];
const paso = (unidad: string) => (esPeso(unidad) ? 0.5 : 1);

type Comprobante = {
  numero: string; cliente: string; contacto: string; entrega: string; lineas: Linea[]; total: number;
};

function Cotizador() {
  const { data: items } = useSuspenseQuery(itemsQuery);
  const { categoria: categoriaURL } = Route.useSearch();
  const categoria = normalizarCategoria(categoriaURL);
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [busqueda, setBusqueda] = useState("");
  const [nombre, setNombre] = useState("");
  const [contacto, setContacto] = useState("");
  const [entrega, setEntrega] = useState("Retiro en local");
  const [aviso, setAviso] = useState("");
  const [comprobante, setComprobante] = useState<Comprobante | null>(null);

  const { lineas, total } = useMemo(() => calcularCotizacion(items, cantidades), [items, cantidades]);
  const visibles = items.filter(
    (i) =>
      (categoria === "Todos" || i.categoria === categoria) &&
      i.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()),
  );

  const fijar = (item: Item, valor: number) =>
    setCantidades((c) => ({ ...c, [item.id]: normalizarCantidad(item.unidad, valor) }));

  const guardar = useMutation({
    mutationFn: async () => {
      const id = crypto.randomUUID();
      const { error } = await supabase.from("cotizaciones").insert({
        id,
        cliente_nombre: nombre.trim(),
        ...(contacto.trim() ? { cliente_contacto: contacto.trim() } : {}),
        tipo_entrega: entrega,
        total,
        detalle_json: lineas.map((l) => ({
          id: l.item.id, nombre: l.item.nombre, unidad: l.item.unidad,
          cantidad: l.cantidad, precio_unitario: l.item.precio_unitario, subtotal: l.subtotal,
        })),
      });
      if (error) throw new Error("No se pudo guardar la cotización");
      return id;
    },
    onSuccess: (id) => {
      setComprobante({
        numero: `#${id.slice(0, 8).toUpperCase()}`, cliente: nombre.trim(), contacto: contacto.trim(),
        entrega, lineas, total,
      });
      setCantidades({});
    },
  });

  const enviar = () => {
    setAviso("");
    if (lineas.length === 0) return setAviso("Agrega al menos un producto.");
    if (!nombre.trim()) return setAviso("Escribe el nombre del cliente.");
    guardar.mutate();
  };

  if (comprobante) {
    const texto = mensajeWhatsApp({
      numero: comprobante.numero, cliente: comprobante.cliente, entrega: comprobante.entrega,
      lineas: comprobante.lineas, total: comprobante.total,
      ...(comprobante.contacto ? { contacto: comprobante.contacto } : {}),
    });
    return (
      <div className="min-h-screen bg-background px-5 py-12 text-foreground">
        <div className="mx-auto max-w-lg rounded-lg border border-border bg-card p-8">
          <p className="flex items-center gap-2 text-sm text-primary"><CheckCircle2 className="size-5" /> Cotización guardada</p>
          <h1 className="mt-2 font-display text-4xl">Cotización {comprobante.numero}</h1>
          <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Cliente</dt><dd>{comprobante.cliente}</dd>
            {comprobante.contacto && (<><dt className="text-muted-foreground">Contacto</dt><dd>{comprobante.contacto}</dd></>)}
            <dt className="text-muted-foreground">Entrega</dt><dd>{comprobante.entrega}</dd>
          </dl>
          <ul className="mt-6 divide-y divide-border border-y border-border text-sm">
            {comprobante.lineas.map((l) => (
              <li key={l.item.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2">
                <span className="min-w-0">{l.cantidad} {l.item.unidad} × {l.item.nombre}<span className="block text-muted-foreground">{formatoPrecio(l.item.precio_unitario)} / {l.item.unidad}</span></span>
                <span>{formatoPrecio(l.subtotal)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-muted-foreground">Total</span>
            <span className="font-display text-3xl text-primary">{formatoPrecio(comprobante.total)}</span>
          </div>
          <a
            href={`https://wa.me/${WHATSAPP_NEGOCIO}?text=${encodeURIComponent(texto)}`}
            target="_blank" rel="noopener noreferrer"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 font-medium text-primary-foreground hover:bg-primary/90"
          >
            <MessageCircle className="size-5" /> Enviar pedido por WhatsApp
          </a>
          <button type="button" onClick={() => setComprobante(null)} className="mt-3 w-full rounded-md border border-border px-4 py-2 text-sm hover:bg-accent">
            Nueva cotización
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-5 py-10">
          <p className="flex items-center gap-2 text-sm uppercase tracking-[0.2em] text-primary">
            <Flame className="size-4" /> Carnicería &amp; Parrilla
          </p>
          <h1 className="mt-3 font-display text-5xl leading-tight md:text-6xl">La Brasa</h1>
          <p className="mt-3 max-w-xl text-muted-foreground">
            Elige tus cortes, ajusta las cantidades y genera tu cotización. Luego envíanos el pedido por WhatsApp.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              aria-label="Buscar producto" placeholder="Buscar corte, embutido o combo…"
              value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
              className="w-full rounded-md border border-input bg-card py-2.5 pl-9 pr-3"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Categorías">
            {CATEGORIAS.map((c) => (
              <Link key={c} to="/" search={{ categoria: c }} aria-pressed={categoria === c}
                className={`rounded-full border px-4 py-1.5 text-sm ${categoria === c ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent"}`}>
                {c}
              </Link>
            ))}
          </div>

          {visibles.length === 0 ? (
            <p className="mt-8 text-muted-foreground">No hay productos que coincidan.</p>
          ) : (
            <ul className="mt-6 divide-y divide-border rounded-lg border border-border bg-card">
              {visibles.map((item) => {
                const cant = cantidades[item.id] ?? 0;
                const s = paso(item.unidad);
                return (
                  <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.nombre}</p>
                      <p className="text-sm text-muted-foreground">
                        <span className="text-primary">{item.categoria}</span> · {formatoPrecio(item.precio_unitario)} / {item.unidad}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button type="button" aria-label={`Quitar ${item.nombre}`} onClick={() => fijar(item, cant - s)} disabled={cant === 0}
                        className="grid size-9 place-items-center rounded-md border border-border hover:bg-accent disabled:opacity-40">
                        <Minus className="size-4" />
                      </button>
                      <input aria-label={`Cantidad de ${item.nombre}`} type="number" min={0} step={esPeso(item.unidad) ? 0.1 : 1}
                        inputMode={esPeso(item.unidad) ? "decimal" : "numeric"} value={cant}
                        onChange={(e) => fijar(item, Number(e.target.value))}
                        className="w-16 rounded-md border border-input bg-background px-2 py-1.5 text-center" />
                      <button type="button" aria-label={`Agregar ${item.nombre}`} onClick={() => fijar(item, cant + s)}
                        className="grid size-9 place-items-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90">
                        <Plus className="size-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-lg border border-border bg-card p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl">Tu cotización</h2>
              {lineas.length > 0 && (
                <button type="button" onClick={() => setCantidades({})} className="text-sm text-muted-foreground hover:text-foreground">
                  Vaciar
                </button>
              )}
            </div>
            {lineas.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">Aún no has agregado productos.</p>
            ) : (
              <ul className="mt-4 space-y-3 text-sm">
                {lineas.map((l) => (
                  <li key={l.item.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3">
                    <span className="min-w-0">
                      <span className="block truncate">{l.item.nombre}</span>
                      <span className="text-muted-foreground">{l.cantidad} {l.item.unidad} × {formatoPrecio(l.item.precio_unitario)}</span>
                    </span>
                    <span>{formatoPrecio(l.subtotal)}</span>
                    <button type="button" aria-label={`Eliminar ${l.item.nombre}`} onClick={() => fijar(l.item, 0)}
                      className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 flex items-baseline justify-between border-t border-border pt-4">
              <span className="text-muted-foreground">Total general</span>
              <span className="font-display text-3xl text-primary" data-testid="total">{formatoPrecio(total)}</span>
            </div>

            <form className="mt-6 space-y-3" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
              <label className="block text-sm">
                Nombre del cliente
                <input maxLength={120} value={nombre} onChange={(e) => setNombre(e.target.value)}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2" />
              </label>
              <label className="block text-sm">
                Teléfono o WhatsApp (opcional)
                <input maxLength={60} inputMode="tel" value={contacto} onChange={(e) => setContacto(e.target.value)}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2" />
              </label>
              <fieldset className="text-sm">
                <legend>Tipo de entrega</legend>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {ENTREGAS.map((op) => (
                    <label key={op} className={`cursor-pointer rounded-md border px-3 py-2 text-center ${entrega === op ? "border-primary bg-accent" : "border-input"}`}>
                      <input type="radio" name="entrega" className="sr-only" checked={entrega === op} onChange={() => setEntrega(op)} />
                      {op}
                    </label>
                  ))}
                </div>
              </fieldset>
              {aviso && <p className="text-sm text-destructive" role="alert">{aviso}</p>}
              {guardar.isError && <p className="text-sm text-destructive" role="alert">No se pudo guardar. Intenta de nuevo.</p>}
              <button type="submit" disabled={guardar.isPending}
                className="w-full rounded-md bg-primary px-4 py-3 font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                {guardar.isPending ? "Guardando…" : "Generar y Guardar Cotización"}
              </button>
            </form>
          </div>
        </aside>
      </main>
    </div>
  );
}
