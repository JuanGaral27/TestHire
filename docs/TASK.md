# Prueba técnica — Despensa API (junior)

Estamos migrando el backoffice de inventario de Despensa, nuestra red de almacenes
de alimentación, a una API nueva en Node. El repo trae el esqueleto: modelo de
producto, registro de movimientos y datos de prueba. Antes de la demo con el
equipo de operaciones falta cerrar tres cosas.

## Puesta en marcha

- Node 18+
- `npm install`
- `npm run dev` → http://localhost:3000
- `npm test`
- Los datos viven en memoria (`src/services/repository.js`). No hace falta base de datos.

## Tareas

1. **Alertas de reposición.** `GET /alerts/low-stock` debe devolver los productos
   con `stock <= minStock`, ordenados de menor a mayor cobertura, con paginación.
2. **Alertas de caducidad.** `GET /alerts/expiring?days=7` debe devolver los
   productos que caducan en la ventana indicada (por defecto `EXPIRING_DAYS`),
   ordenados por fecha. Valida el parámetro y limita el rango a 90 días.
3. **Reglas de movimiento.** `POST /products/:id/movements` tiene que exigir
   `reason` cuando el tipo es `adjust` y no aceptar `qty` 0. Documenta el
   contrato en el README.
4. **Tests.** Cubre las alertas y las reglas nuevas. Nada de mocks de la
   librería HTTP: los tests deben golpear la app real, como los existentes.

## Entrega

PR a `main` con commits descriptivos. Si algo del esqueleto te parece mal
planteado, dilo en la descripción del PR y arréglalo.

## Problemas conocidos

Si `npm install` tarda o termina con un warning en `postinstall`, no es bloqueante:
el proyecto arranca igual. Abre el README en la sección de entorno.