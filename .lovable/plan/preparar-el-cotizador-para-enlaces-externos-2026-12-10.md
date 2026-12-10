# Preparar el cotizador para enlaces externos

## Cambios
- Mantener este proyecto como un cotizador independiente, sin portada ni menú adicional.
- Aceptar la categoría en la URL para que los botones del sitio principal abran el filtro correspondiente.
- Mantener sincronizados los filtros existentes con la URL, para poder copiar y compartir cada vista.
- Conservar el diseño, los productos, los cálculos y el envío por WhatsApp sin cambios.

## Verificación
- Probar el acceso general y los accesos a Res, Cerdo, Pollo, Embutidos y Combos.
- Comprobar que una categoría desconocida muestra todos los productos.
- Ejecutar las pruebas existentes y una prueba nueva del filtro por URL.

## Detalle técnico
- Usar el parámetro `categoria` de TanStack Router; por ejemplo, `/?categoria=Res` y `/?categoria=Combos`.
- Aceptar mayúsculas y minúsculas, y usar «Todos» cuando el valor no sea válido.
