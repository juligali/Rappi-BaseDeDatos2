# Rappi - Gestion de pedidos y entregas

Sitio web demo para administrar pedidos, comercios, productos, pagos, repartidores, estados de entrega y seguimiento a domicilio.

## Ejecutar

```bash
npm install
npm start
```

Despues abrir:

```text
http://localhost:3000
```

## Que incluye

- Panel de pedidos con busqueda.
- Detalle de pago, repartidor, productos y ubicacion.
- Vista de tracking en tiempo real simulada.
- Vista del modelo de datos SQL y NoSQL.
- Endpoint `/api/dashboard` usado por el frontend.
- Endpoint `/api/schema-map` con la separacion entre bases.

## MySQL + MongoDB

El servidor ya esta preparado para trabajar con las dos bases:

- MySQL guarda datos estructurados: usuarios, comercios, productos, pedidos, pagos, repartidores y estados de entrega.
- MongoDB guarda datos flexibles: ubicaciones en tiempo real, historial de seguimiento y recomendaciones personalizadas.

Por defecto el proyecto corre en `DB_MODE=mock`, con datos de prueba. Para activar las bases reales:

1. Copia `.env.example` como `.env`.
2. Cambia `DB_MODE=mock` por `DB_MODE=real`.
3. Completa tus datos de MySQL y MongoDB.
4. Crea la base `rappi` en MySQL y ejecuta `database/schema.sql`.
5. Carga datos de ejemplo con `database/mysql-seed.sql`.
6. Carga los documentos MongoDB con `database/mongodb-seed.js`.
7. Inicia el servidor con `npm start`.

Tambien podes cargar y revisar MongoDB desde terminal con:

```bash
npm run mongo:seed
npm run mongo:check
```

Ejemplo de `.env`:

```text
PORT=3000
DB_MODE=real

MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=tu_password
MYSQL_DATABASE=rappi

MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DATABASE=rappi
```

Ejemplo de flujo:

1. El frontend llama a `/api/dashboard`.
2. El servidor consulta MySQL para pedidos, usuarios, comercios, productos, pagos y repartidores.
3. El servidor consulta MongoDB para ubicaciones, eventos de seguimiento y recomendaciones.
4. El servidor une ambas respuestas y devuelve un JSON unico al frontend.

## Archivos de base de datos

- `database/schema.sql`: estructura relacional base.
- `database/mysql-seed.sql`: datos de ejemplo para MySQL.
- `database/mongodb-seed.js`: datos de ejemplo para MongoDB.
- `database/nosql-examples.json`: documentos de ejemplo en JSON.
