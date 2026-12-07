import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Minus, Plus, Flame, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { calcularCotizacion, formatoPrecio, type Item } from "@/lib/cotizacion";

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

const CATEGORIAS = ["Res", "Cerdo", "Pollo", "Embutidos", "Combos"];

function paso(unidad: string) {
  return unidad === "kg" || unidad === "lb" ? 0.5 : 1;
}

function Cotizador() {
  const { data: items } = useSuspenseQuery(itemsQuery);
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [nombre, setNombre] = useState("");
  const [contacto, setContacto] = useState("");
  const [entrega, setEntrega] = useState("Retiro en local");
  const [enviada, setEnviada] = useState(false);

  const { lineas, total } = useMemo(() => calcularCotizacion(items, cantidades), [items, cantidades]);

  const cambiar = (id: string, valor: number) =>
    setCantidades((c) => ({ ...c, [id]: Math.max(0, Math.round(valor * 100) / 100) }));

  const enviar = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("cotizaciones").insert({
        cliente_nombre: nombre.trim(),
        ...(contacto.trim() ? { cliente_contacto: contacto.trim() } : {}),
        tipo_entrega: entrega,
        total,
        detalle_json: lineas.map((l) => ({
          item_id: l.item.id,
          nombre: l.item.nombre,
          unidad: l.item.unidad,
          cantidad: l.cantidad,
          precio_unitario: l.item.precio_unitario,
          subtotal: l.subtotal,
        })),
      });
      if (error) throw new Error("No se pudo enviar la cotización");
    },
    onSuccess: () => {
      setEnviada(true);
      setCantidades({});
    },
  });

  const puedeEnviar = lineas.length > 0 && nombre.trim().length > 0 && !enviar.isPending;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-5 py-10">
          <p className="flex items-center gap-2 text-sm uppercase tracking-[0.2em] text-primary">
            <Flame className="size-4" /> Carnicería &amp; Parrilla
          </p>
          <h1 className="mt-3 font-display text-5xl leading-tight md:text-6xl">La Brasa</h1>
          <p className="mt-3 max-w-xl text-muted-foreground">
            Elige tus cortes, ajusta las cantidades y envíanos tu cotización. Te confirmamos disponibilidad por WhatsApp.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="space-y-10">
          {CATEGORIAS.map((cat) => {
            const grupo = items.filter((i) => i.categoria === cat);
            if (grupo.length === 0) return null;
            return (
              <div key={cat}>
                <h2 className="mb-4 font-display text-2xl text-primary">{cat}</h2>
                <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                  {grupo.map((item) => {
                    const cant = cantidades[item.id] ?? 0;
                    const s = paso(item.unidad);
                    return (
                      <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-4">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{item.nombre}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatoPrecio(item.precio_unitario)} / {item.unidad}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            aria-label={`Quitar ${item.nombre}`}
                            onClick={() => cambiar(item.id, cant - s)}
                            disabled={cant === 0}
                            className="grid size-9 place-items-center rounded-md border border-border hover:bg-accent disabled:opacity-40"
                          >
                            <Minus className="size-4" />
                          </button>
                          <input
                            aria-label={`Cantidad de ${item.nombre}`}
                            type="number"
                            min={0}
                            step={s}
                            value={cant}
                            onChange={(e) => cambiar(item.id, Number(e.target.value) || 0)}
                            className="w-16 rounded-md border border-input bg-background px-2 py-1.5 text-center"
                          />
                          <button
                            type="button"
                            aria-label={`Agregar ${item.nombre}`}
                            onClick={() => cambiar(item.id, cant + s)}
                            className="grid size-9 place-items-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90"
                          >
                            <Plus className="size-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </section>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-lg border border-border bg-card p-6">
            <h2 className="font-display text-2xl">Tu cotización</h2>
            {enviada && (
              <div className="mt-4 flex gap-2 rounded-md bg-accent p-3 text-sm text-accent-foreground" role="status">
                <CheckCircle2 className="size-5 shrink-0 text-primary" />
                ¡Cotización enviada! Pronto te contactaremos.
              </div>
            )}
            {lineas.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">Aún no has agregado productos.</p>
            ) : (
              <ul className="mt-4 space-y-2 text-sm">
                {lineas.map((l) => (
                  <li key={l.item.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                    <span className="min-w-0 truncate">
                      {l.cantidad} {l.item.unidad} · {l.item.nombre}
                    </span>
                    <span>{formatoPrecio(l.subtotal)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 flex items-baseline justify-between border-t border-border pt-4">
              <span className="text-muted-foreground">Total</span>
              <span className="font-display text-3xl text-primary" data-testid="total">{formatoPrecio(total)}</span>
            </div>

            <form
              className="mt-6 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                setEnviada(false);
                if (puedeEnviar) enviar.mutate();
              }}
            >
              <label className="block text-sm">
                Nombre
                <input required maxLength={120} value={nombre} onChange={(e) => setNombre(e.target.value)}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2" />
              </label>
              <label className="block text-sm">
                Teléfono o WhatsApp (opcional)
                <input maxLength={60} value={contacto} onChange={(e) => setContacto(e.target.value)}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2" />
              </label>
              <fieldset className="text-sm">
                <legend>Entrega</legend>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {["Retiro en local", "Envío a domicilio"].map((op) => (
                    <label key={op} className={`cursor-pointer rounded-md border px-3 py-2 text-center ${entrega === op ? "border-primary bg-accent" : "border-input"}`}>
                      <input type="radio" name="entrega" className="sr-only" checked={entrega === op} onChange={() => setEntrega(op)} />
                      {op}
                    </label>
                  ))}
                </div>
              </fieldset>
              {enviar.isError && <p className="text-sm text-destructive">No se pudo enviar. Intenta de nuevo.</p>}
              <button type="submit" disabled={!puedeEnviar}
                className="w-full rounded-md bg-primary px-4 py-3 font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                {enviar.isPending ? "Enviando…" : "Enviar cotización"}
              </button>
            </form>
          </div>
        </aside>
      </main>
    </div>
  );
}
