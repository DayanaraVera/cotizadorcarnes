CREATE TABLE public.items_cotizables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  categoria text NOT NULL CHECK (categoria IN ('Res','Cerdo','Pollo','Embutidos','Combos')),
  unidad text NOT NULL DEFAULT 'kg' CHECK (unidad IN ('kg','lb','paquete','combo')),
  precio_unitario numeric(10,2) NOT NULL CHECK (precio_unitario >= 0),
  activo boolean NOT NULL DEFAULT true,
  creado_en timestamptz DEFAULT now()
);
CREATE TABLE public.cotizaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_nombre text NOT NULL CHECK (length(cliente_nombre) BETWEEN 1 AND 120),
  cliente_contacto text CHECK (length(cliente_contacto) <= 60),
  tipo_entrega text DEFAULT 'Retiro en local' CHECK (tipo_entrega IN ('Retiro en local','Envío a domicilio')),
  detalle_json jsonb NOT NULL,
  total numeric(10,2) NOT NULL CHECK (total >= 0),
  creado_en timestamptz DEFAULT now()
);
CREATE INDEX items_cotizables_activo_idx ON public.items_cotizables (activo);
GRANT SELECT ON public.items_cotizables TO anon, authenticated;
GRANT INSERT ON public.cotizaciones TO anon, authenticated;
GRANT ALL ON public.items_cotizables, public.cotizaciones TO service_role;
ALTER TABLE public.items_cotizables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cotizaciones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lectura publica de items activos" ON public.items_cotizables FOR SELECT TO anon, authenticated USING (activo = true);
CREATE POLICY "Insercion publica de cotizaciones" ON public.cotizaciones FOR INSERT TO anon, authenticated WITH CHECK (true);
INSERT INTO public.items_cotizables (nombre, categoria, unidad, precio_unitario) VALUES
  ('Lomo fino', 'Res', 'kg', 18.50),
  ('Picaña', 'Res', 'kg', 15.90),
  ('Costilla de res', 'Res', 'kg', 9.80),
  ('Chuleta de cerdo', 'Cerdo', 'kg', 8.40),
  ('Costillas BBQ de cerdo', 'Cerdo', 'kg', 9.20),
  ('Pechuga de pollo', 'Pollo', 'kg', 6.75),
  ('Chorizo parrillero', 'Embutidos', 'paquete', 5.50),
  ('Combo Parrillero Familiar (4 personas)', 'Combos', 'combo', 42.00);