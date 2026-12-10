# Conectar la navegación con el cotizador

## Cambios
- Mantener el cotizador como página principal, tal como está construido actualmente.
- Añadir un menú sencillo y botones «Cotizar ahora» y «Armar mi parrilla» que lleven directamente a los productos.
- Guardar la categoría elegida en la URL; «Armar mi parrilla» abrirá la categoría Combos y los filtros usarán enlaces compartibles.
- Conservar el diseño, los productos, los cálculos y el envío por WhatsApp sin cambios.

## Verificación
- Probar que los accesos generales abren todos los productos.
- Probar que el acceso de parrilla abre Combos y que los demás filtros siguen funcionando.
- Ejecutar las pruebas existentes y una prueba del filtro por URL.

## Detalle técnico
- Usar enlaces de TanStack Router con el parámetro de búsqueda `categoria` y anclas internas para desplazarse al cotizador.
- Validar categorías desconocidas como «Todos» para evitar filtros vacíos por enlaces incorrectos.
