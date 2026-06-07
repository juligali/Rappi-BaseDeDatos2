# Trabajo practico - Rappi

## Plataforma y funcionalidad elegida

La plataforma elegida es Rappi. La funcionalidad seleccionada es la gestion de pedidos y entregas a domicilio.

Esta funcionalidad combina datos estructurados y no estructurados:

- Datos estructurados: usuarios, comercios, productos, pedidos, pagos, repartidores y estados de entrega.
- Datos no estructurados o flexibles: ubicaciones en tiempo real e historial de seguimiento del pedido.

## Modelo relacional - MySQL

MySQL se usa para los datos transaccionales, porque necesitan integridad, claves primarias, claves foraneas y consistencia fuerte.

```mermaid
erDiagram
  USUARIOS ||--o{ PEDIDOS : realiza
  COMERCIOS ||--o{ PRODUCTOS : ofrece
  COMERCIOS ||--o{ PEDIDOS : recibe
  REPARTIDORES ||--o{ PEDIDOS : entrega
  PEDIDOS ||--o{ PAGOS : registra
  PEDIDOS ||--o{ ESTADOS_ENTREGA : cambia
  PEDIDOS ||--o{ PEDIDO_PRODUCTOS : incluye
  PRODUCTOS ||--o{ PEDIDO_PRODUCTOS : aparece

  USUARIOS {
    int id PK
    varchar nombre
    varchar email
    varchar telefono
  }

  COMERCIOS {
    int id PK
    varchar nombre
    varchar categoria
    varchar zona
  }

  PRODUCTOS {
    int id PK
    int comercio_id FK
    varchar nombre
    decimal precio
  }

  REPARTIDORES {
    int id PK
    varchar nombre
    varchar vehiculo
    varchar estado
  }

  PEDIDOS {
    int id PK
    int usuario_id FK
    int comercio_id FK
    int repartidor_id FK
    decimal total
    varchar estado
    timestamp creado
  }

  PEDIDO_PRODUCTOS {
    int pedido_id FK
    int producto_id FK
    int cantidad
  }

  PAGOS {
    int id PK
    int pedido_id FK
    varchar metodo
    varchar estado
    decimal monto
  }

  ESTADOS_ENTREGA {
    int id PK
    int pedido_id FK
    varchar estado
    timestamp fecha
  }
```

Justificacion:

- `usuarios`, `comercios`, `productos`, `pedidos`, `pagos` y `repartidores` tienen relaciones claras.
- `pedido_productos` resuelve la relacion muchos a muchos entre pedidos y productos.
- `estados_entrega` permite guardar los cambios principales de estado.
- MySQL permite usar transacciones para que un pedido no quede cargado a medias.

Pros:

- Muy buena consistencia.
- Consultas SQL claras.
- Relaciones y claves foraneas.
- Ideal para pagos, pedidos y datos que deben ser exactos.

Contras:

- Menos flexible para datos que cambian mucho de forma.
- Escalar escrituras masivas en tiempo real puede ser mas complejo.

## Modelo no relacional - MongoDB

MongoDB se usa para datos flexibles y de alta variacion. En este caso: ubicacion en tiempo real e historial de seguimiento.

Coleccion `ubicaciones_tiempo_real`:

```json
{
  "pedidoId": 1001,
  "repartidorId": 2,
  "lat": -34.5822,
  "lng": -58.4251,
  "precisionM": 12,
  "actualizado": "12:45"
}
```

Coleccion `historial_seguimiento`:

```json
{
  "pedidoId": 1001,
  "eventos": [
    { "hora": "11:35", "evento": "Pedido confirmado" },
    { "hora": "12:17", "evento": "Repartidor retiro el pedido" },
    { "hora": "12:45", "evento": "En camino al domicilio" }
  ]
}
```

Justificacion:

- La ubicacion en tiempo real cambia constantemente.
- El historial puede crecer con eventos distintos segun cada pedido.
- MongoDB permite guardar documentos sin forzar todas las columnas de antemano.

Pros:

- Flexible para documentos con estructuras variables.
- Buena opcion para eventos y tracking.
- Modelo JSON facil de consumir desde Node.js.

Contras:

- No reemplaza bien a un modelo relacional cuando hay muchas relaciones fuertes.
- La consistencia entre colecciones y otra base externa debe manejarse desde la aplicacion.

## Lenguaje elegido y drivers

El lenguaje elegido es Node.js.

Motivos:

- Es uno de los lenguajes vistos en clase.
- Usa JavaScript tanto en frontend como en backend.
- Tiene drivers maduros para MySQL y MongoDB.
- Es simple para armar una API web que conecte ambas bases.

Driver para MySQL:

```text
mysql2
```

Uso en el codigo:

```js
const mysql = require("mysql2/promise");
```

Ventajas:

- Soporta promesas con `mysql2/promise`.
- Permite pools de conexiones.
- Compatible con MySQL 8.
- Sirve para transacciones con `beginTransaction`, `commit` y `rollback`.

Desventajas:

- Es especifico para MySQL/MariaDB.
- No es un ORM; hay que escribir SQL manualmente.

Driver para MongoDB:

```text
mongodb
```

Uso en el codigo:

```js
const { MongoClient } = require("mongodb");
```

Ventajas:

- Es el driver oficial de MongoDB para Node.js.
- Soporta sesiones y transacciones.
- Permite trabajar directamente con documentos BSON/JSON.
- Funciona con MongoDB local y MongoDB Atlas.

Desventajas:

- Para usar transacciones reales MongoDB debe estar en replica set o Atlas.
- Al no ser ORM, hay que controlar validaciones desde la aplicacion.

Drivers no elegidos:

- `mysql`: es mas antiguo y menos comodo para codigo moderno con promesas.
- `sequelize`: facilita modelos ORM, pero agrega abstraccion innecesaria para este TP y puede ocultar el SQL.
- `mongoose`: es muy usado con MongoDB, pero agrega esquemas y modelos propios; para este trabajo conviene mostrar el documento MongoDB directamente con el driver oficial.
- `Prisma`: es potente, pero esta mas orientado a bases relacionales y agrega una capa extra que no era necesaria para explicar los drivers.

## Transaccion entre ambas bases

La transaccion implementada esta en:

```text
POST /api/pedidos
```

El codigo se encuentra en `server.js`, funcion `createOrderAcrossDatabases`.

Acciones de la transaccion:

- En MySQL inserta el pedido, productos del pedido, pago y estado inicial.
- En MongoDB inserta ubicacion inicial e historial de seguimiento.
- Si falla una operacion, se hace rollback en MySQL.
- En MongoDB local standalone se aplica rollback compensado borrando los documentos creados para ese `pedidoId`.
- Si MongoDB esta en Atlas o replica set, se puede activar `MONGODB_TRANSACTIONS=true` para usar transacciones nativas con sesion.

Diagrama de flujo:

```mermaid
flowchart TD
  A["Inicio: POST /api/pedidos"] --> B["Abrir transaccion MySQL"]
  B --> C["Abrir sesion/transaccion MongoDB"]
  C --> D["Insertar pedido, pago y estado en MySQL"]
  D --> E["Insertar ubicacion e historial en MongoDB"]
  E --> F{"Fallo antes de confirmar?"}
  F -->|Si| G["Abortar transaccion o borrar documentos MongoDB"]
  G --> H["Rollback MySQL"]
  H --> I["Responder error"]
  F -->|No| J["Confirmar MongoDB o dejar documentos escritos"]
  J --> K["Commit MySQL"]
  K --> L["Responder pedido creado"]
  J --> M{"Falla commit MySQL?"}
  M -->|Si| N["Compensar: borrar documentos MongoDB del pedido"]
  N --> I
```

Limitacion importante:

MySQL y MongoDB son motores distintos y no comparten un coordinador de transacciones distribuido. Por eso, la aplicacion coordina las dos transacciones. En un entorno real se recomienda usar patrones como Saga, outbox transaccional o un coordinador de dos fases si la arquitectura lo exige.
