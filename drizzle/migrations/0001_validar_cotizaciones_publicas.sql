DROP POLICY "Insercion publica de cotizaciones" ON public.cotizaciones;

CREATE POLICY "Insercion publica de cotizaciones"
ON public.cotizaciones
FOR INSERT
TO anon, authenticated
WITH CHECK (
  char_length(btrim(cliente_nombre)) BETWEEN 1 AND 120
  AND (
    cliente_contacto IS NULL
    OR char_length(btrim(cliente_contacto)) BETWEEN 1 AND 60
  )
  AND tipo_entrega IN ('Retiro en local', 'Envío a domicilio')
  AND total > 0
  AND total <= 1000000
  AND jsonb_typeof(detalle_json) = 'array'
  AND jsonb_array_length(detalle_json) BETWEEN 1 AND 100
  AND pg_column_size(detalle_json) <= 50000
);