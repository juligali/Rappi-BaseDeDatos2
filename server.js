const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { URL } = require("node:url");

loadEnvFile();

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");
const DB_MODE = process.env.DB_MODE || "mock";

const mockSqlData = {
  usuarios: [
    { id: 1, nombre: "Juliana Torres", email: "juliana@mail.com", telefono: "+54 11 4012-7777", zona: "Villa Urquiza" },
    { id: 2, nombre: "Mateo Silva", email: "mateo@mail.com", telefono: "+54 11 5120-8899", zona: "Villa Pueyrredon" },
    { id: 3, nombre: "Camila Ruiz", email: "camila@mail.com", telefono: "+54 11 6322-9810", zona: "Recoleta" },
    { id: 4, nombre: "Lucas Gomez", email: "lucas@mail.com", telefono: "+54 11 7180-2244", zona: "Vicente Lopez" }
  ],
  comercios: [
    { id: 1, nombre: "Burger Club", categoria: "Hamburguesas", zona: "Palermo" },
    { id: 2, nombre: "Sushi Norte", categoria: "Sushi", zona: "Belgrano" },
    { id: 3, nombre: "Market Express", categoria: "Supermercado", zona: "Recoleta" }
  ],
  productos: [
    { id: 1, comercioId: 1, nombre: "Combo doble cheddar", precio: 8900 },
    { id: 2, comercioId: 2, nombre: "Roll salmon x12", precio: 11200 },
    { id: 3, comercioId: 3, nombre: "Canasta desayuno", precio: 7300 }
  ],
  repartidores: [
    { id: 1, nombre: "Nico Pereyra", vehiculo: "Moto", estado: "Disponible" },
    { id: 2, nombre: "Sofi Benitez", vehiculo: "Bicicleta", estado: "En entrega" },
    { id: 3, nombre: "Leo Martinez", vehiculo: "Moto", estado: "Disponible" }
  ],
  pedidos: [
    {
      id: 1001,
      usuarioId: 1,
      comercioId: 1,
      repartidorId: 2,
      productoIds: [1],
      total: 8900,
      pago: "Tarjeta",
      estado: "En camino",
      creado: "2026-06-07T11:35:00-03:00"
    },
    {
      id: 1002,
      usuarioId: 2,
      comercioId: 2,
      repartidorId: 1,
      productoIds: [2],
      total: 11200,
      pago: "Mercado Pago",
      estado: "Preparando",
      creado: "2026-06-07T12:10:00-03:00"
    },
    {
      id: 1003,
      usuarioId: 3,
      comercioId: 3,
      repartidorId: 3,
      productoIds: [3],
      total: 7300,
      pago: "Efectivo",
      estado: "Asignado",
      creado: "2026-06-07T12:28:00-03:00"
    }
  ]
};

const mockNoSqlData = {
  ubicacionesTiempoReal: {
    1001: { zona: "Villa Urquiza", lat: -34.5822, lng: -58.4251, precisionM: 12, actualizado: "12:45" },
    1002: { zona: "Villa Pueyrredon", lat: -34.5645, lng: -58.4547, precisionM: 18, actualizado: "12:43" },
    1003: { zona: "Recoleta", lat: -34.5897, lng: -58.3974, precisionM: 9, actualizado: "12:44" }
  },
  historialSeguimiento: {
    1001: [
      { hora: "11:35", evento: "Pedido confirmado" },
      { hora: "11:48", evento: "Comercio comenzo la preparacion" },
      { hora: "12:17", evento: "Repartidor retiro el pedido" },
      { hora: "12:45", evento: "En camino al domicilio" }
    ],
    1002: [
      { hora: "12:10", evento: "Pedido confirmado" },
      { hora: "12:21", evento: "Comercio comenzo la preparacion" }
    ],
    1003: [
      { hora: "12:28", evento: "Pedido confirmado" },
      { hora: "12:33", evento: "Repartidor asignado" }
    ]
  },
  recomendacionesPersonalizadas: {}
};

let mysqlPool;
let mongoClient;

function loadEnvFile() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const index = trimmed.indexOf("=");
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

function requireDependency(packageName, installName = packageName) {
  try {
    return require(packageName);
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    throw new Error(`Falta instalar ${installName}. Ejecuta: npm install`);
  }
}

async function getMysqlPool() {
  if (mysqlPool) return mysqlPool;

  const mysql = requireDependency("mysql2/promise", "mysql2");
  mysqlPool = mysql.createPool({
    host: process.env.MYSQL_HOST || "localhost",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "rappi",
    waitForConnections: true,
    connectionLimit: 10
  });

  return mysqlPool;
}

async function getMongoDb() {
  const client = await getMongoClient();
  return client.db(process.env.MONGODB_DATABASE || "rappi");
}

async function getMongoClient() {
  if (!mongoClient) {
    const { MongoClient } = requireDependency("mongodb");
    mongoClient = new MongoClient(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017");
    await mongoClient.connect();
  }

  return mongoClient;
}

function normalizeMysqlRows(rows) {
  return {
    usuarios: rows.usuarios,
    comercios: rows.comercios,
    productos: rows.productos.map((item) => ({
      id: item.id,
      comercioId: item.comercio_id,
      nombre: item.nombre,
      precio: Number(item.precio)
    })),
    repartidores: rows.repartidores,
    pedidos: rows.pedidos.map((item) => ({
      id: item.id,
      usuarioId: item.usuario_id,
      comercioId: item.comercio_id,
      repartidorId: item.repartidor_id,
      productoIds: String(item.producto_ids || "")
        .split(",")
        .filter(Boolean)
        .map(Number),
      total: Number(item.total),
      pago: item.pago || "Pendiente",
      estado: item.estado,
      creado: item.creado
    }))
  };
}

async function readSqlData() {
  if (DB_MODE !== "real") return mockSqlData;

  const pool = await getMysqlPool();
  const [usuarios] = await pool.query("SELECT id, nombre, email, telefono, zona FROM usuarios ORDER BY id");
  const [comercios] = await pool.query("SELECT id, nombre, categoria, zona FROM comercios ORDER BY id");
  const [productos] = await pool.query("SELECT id, comercio_id, nombre, precio FROM productos ORDER BY id");
  const [repartidores] = await pool.query("SELECT id, nombre, vehiculo, estado FROM repartidores ORDER BY id");
  const [pedidos] = await pool.query(`
    SELECT
      p.id,
      p.usuario_id,
      p.comercio_id,
      p.repartidor_id,
      p.total,
      p.estado,
      p.creado,
      MAX(pg.metodo) AS pago,
      GROUP_CONCAT(pp.producto_id ORDER BY pp.producto_id) AS producto_ids
    FROM pedidos p
    LEFT JOIN pagos pg ON pg.pedido_id = p.id
    LEFT JOIN pedido_productos pp ON pp.pedido_id = p.id
    GROUP BY p.id
    ORDER BY p.creado DESC
  `);

  return normalizeMysqlRows({ usuarios, comercios, productos, repartidores, pedidos });
}

async function readNoSqlData() {
  if (DB_MODE !== "real") return mockNoSqlData;

  const db = await getMongoDb();
  const [ubicaciones, historiales] = await Promise.all([
    db.collection("ubicaciones_tiempo_real").find({}).toArray(),
    db.collection("historial_seguimiento").find({}).toArray()
  ]);

  return {
    ubicacionesTiempoReal: Object.fromEntries(
      ubicaciones.map((item) => [
        item.pedidoId,
        {
          lat: item.lat,
          lng: item.lng,
          zona: item.zona,
          precisionM: item.precisionM,
          actualizado: item.actualizado
        }
      ])
    ),
    historialSeguimiento: Object.fromEntries(
      historiales.map((item) => [item.pedidoId, item.eventos || []])
    )
  };
}

async function hydrateOrders() {
  const [sqlData, noSqlData] = await Promise.all([readSqlData(), readNoSqlData()]);

  const pedidos = sqlData.pedidos.map((pedido) => {
    const usuario = sqlData.usuarios.find((item) => item.id === pedido.usuarioId);
    const comercio = sqlData.comercios.find((item) => item.id === pedido.comercioId);
    const repartidor = sqlData.repartidores.find((item) => item.id === pedido.repartidorId);
    const productos = sqlData.productos.filter((item) => pedido.productoIds.includes(item.id));

    return {
      ...pedido,
      usuario,
      comercio,
      repartidor,
      productos,
      ubicacion: noSqlData.ubicacionesTiempoReal[pedido.id] || null,
      seguimiento: noSqlData.historialSeguimiento[pedido.id] || []
    };
  });

  return {
    pedidos,
    usuarios: sqlData.usuarios,
    comercios: sqlData.comercios,
    repartidores: sqlData.repartidores,
    productos: sqlData.productos
  };
}

function sendJson(res, payload, status = 200) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("El cuerpo de la solicitud es demasiado grande."));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!body.trim()) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("El cuerpo debe ser JSON valido."));
      }
    });
    req.on("error", reject);
  });
}

function buildOrderPayload(body = {}) {
  const zona = body.zona || "Villa Urquiza";

  return {
    usuarioId: Number(body.usuarioId || 1),
    comercioId: Number(body.comercioId || 1),
    repartidorId: Number(body.repartidorId || 2),
    productoIds: Array.isArray(body.productoIds) && body.productoIds.length
      ? body.productoIds.map(Number)
      : [1],
    total: Number(body.total || 8900),
    metodoPago: body.metodoPago || "Tarjeta",
    estado: body.estado || "Pedido a confirmar",
    ubicacion: body.ubicacion || {
      zona,
      lat: -34.5822,
      lng: -58.4251,
      precisionM: 15,
      actualizado: new Date().toISOString()
    },
    recomendaciones: []
  };
}

async function getNextMysqlId(connection, tableName) {
  const [rows] = await connection.query(`SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM ${tableName}`);
  return rows[0].nextId;
}

async function createOrderAcrossDatabases(body) {
  if (DB_MODE !== "real") {
    throw new Error("La transaccion real requiere DB_MODE=real en .env.");
  }

  const payload = buildOrderPayload(body);
  const pool = await getMysqlPool();
  const mongoClientInstance = await getMongoClient();
  const mongoDb = mongoClientInstance.db(process.env.MONGODB_DATABASE || "rappi");
  const mysqlConnection = await pool.getConnection();
  const useMongoTransactions = process.env.MONGODB_TRANSACTIONS === "true";
  const mongoSession = useMongoTransactions ? mongoClientInstance.startSession() : null;
  const mongoOptions = useMongoTransactions ? { session: mongoSession } : {};

  let pedidoId;
  let mongoDocsWritten = false;

  try {
    await mysqlConnection.beginTransaction();
    if (useMongoTransactions) mongoSession.startTransaction();

    pedidoId = await getNextMysqlId(mysqlConnection, "pedidos");
    const pagoId = await getNextMysqlId(mysqlConnection, "pagos");
    const estadoId = await getNextMysqlId(mysqlConnection, "estados_entrega");

    await mysqlConnection.query(
      `INSERT INTO pedidos
        (id, usuario_id, comercio_id, repartidor_id, total, estado, creado)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [pedidoId, payload.usuarioId, payload.comercioId, payload.repartidorId, payload.total, payload.estado]
    );

    for (const productoId of payload.productoIds) {
      await mysqlConnection.query(
        "INSERT INTO pedido_productos (pedido_id, producto_id, cantidad) VALUES (?, ?, ?)",
        [pedidoId, productoId, 1]
      );
    }

    await mysqlConnection.query(
      "INSERT INTO pagos (id, pedido_id, metodo, estado, monto) VALUES (?, ?, ?, ?, ?)",
      [pagoId, pedidoId, payload.metodoPago, "Aprobado", payload.total]
    );

    await mysqlConnection.query(
      "INSERT INTO estados_entrega (id, pedido_id, estado, fecha) VALUES (?, ?, ?, NOW())",
      [estadoId, pedidoId, payload.estado]
    );

    await mongoDb.collection("ubicaciones_tiempo_real").insertOne(
      {
        pedidoId,
        repartidorId: payload.repartidorId,
        ...payload.ubicacion
      },
      mongoOptions
    );

    await mongoDb.collection("historial_seguimiento").insertOne(
      {
        pedidoId,
        eventos: [
          { hora: new Date().toISOString(), evento: "Pedido a confirmar" }
        ]
      },
      mongoOptions
    );

    mongoDocsWritten = true;
    if (useMongoTransactions) await mongoSession.commitTransaction();
    await mysqlConnection.commit();

    return { pedidoId, estado: "confirmado" };
  } catch (error) {
    if (useMongoTransactions) {
      try {
        await mongoSession.abortTransaction();
      } catch {
        // La sesion puede no tener una transaccion activa si MongoDB rechazo el inicio.
      }
    }

    await mysqlConnection.rollback();

    if (!useMongoTransactions && mongoDocsWritten && pedidoId) {
      await Promise.all([
        mongoDb.collection("ubicaciones_tiempo_real").deleteOne({ pedidoId }),
        mongoDb.collection("historial_seguimiento").deleteOne({ pedidoId })
      ]);
    }

    throw error;
  } finally {
    if (mongoSession) await mongoSession.endSession();
    mysqlConnection.release();
  }
}

async function deleteOrderAcrossDatabases(pedidoId) {
  if (DB_MODE !== "real") {
    throw new Error("El borrado real requiere DB_MODE=real en .env.");
  }

  const pool = await getMysqlPool();
  const mongoDb = await getMongoDb();
  const mysqlConnection = await pool.getConnection();

  try {
    await mysqlConnection.beginTransaction();
    await mysqlConnection.query("DELETE FROM pagos WHERE pedido_id = ?", [pedidoId]);
    await mysqlConnection.query("DELETE FROM estados_entrega WHERE pedido_id = ?", [pedidoId]);
    await mysqlConnection.query("DELETE FROM pedido_productos WHERE pedido_id = ?", [pedidoId]);
    const [result] = await mysqlConnection.query("DELETE FROM pedidos WHERE id = ?", [pedidoId]);
    await mysqlConnection.commit();

    await Promise.all([
      mongoDb.collection("ubicaciones_tiempo_real").deleteMany({ pedidoId }),
      mongoDb.collection("historial_seguimiento").deleteMany({ pedidoId })
    ]);

    return { pedidoId, borrado: result.affectedRows > 0 };
  } catch (error) {
    await mysqlConnection.rollback();
    throw error;
  } finally {
    mysqlConnection.release();
  }
}

async function handleApi(req, res, pathname) {
  if (pathname === "/api/pedidos" && req.method === "POST") {
    const body = await readJsonBody(req);
    const result = await createOrderAcrossDatabases(body);
    sendJson(res, result, 201);
    return true;
  }

  const deleteMatch = pathname.match(/^\/api\/pedidos\/(\d+)$/);
  if (deleteMatch && req.method === "DELETE") {
    const result = await deleteOrderAcrossDatabases(Number(deleteMatch[1]));
    sendJson(res, result);
    return true;
  }

  if (pathname === "/api/dashboard") {
    const data = await hydrateOrders();
    const ingresos = data.pedidos.reduce((sum, pedido) => sum + pedido.total, 0);
    const enCurso = data.pedidos.filter((pedido) => pedido.estado !== "Entregado").length;

    sendJson(res, {
      modoDatos: DB_MODE === "real" ? "MySQL + MongoDB" : "Demo sin bases reales",
      resumen: {
        pedidos: data.pedidos.length,
        comercios: data.comercios.length,
        repartidores: data.repartidores.length,
        ingresos,
        enCurso
      },
      pedidos: data.pedidos,
      usuarios: data.usuarios,
      comercios: data.comercios,
      repartidores: data.repartidores,
      productos: data.productos
    });
    return true;
  }

  if (pathname === "/api/schema-map") {
    sendJson(res, {
      modoDatos: DB_MODE,
      mysql: ["usuarios", "comercios", "productos", "pedidos", "pedido_productos", "pagos", "repartidores", "estados_entrega"],
      mongodb: ["ubicaciones_tiempo_real", "historial_seguimiento"],
      nota: "Con DB_MODE=real el servidor lee pedidos desde MySQL y seguimiento desde MongoDB."
    });
    return true;
  }

  if (pathname === "/api/health") {
    sendJson(res, {
      ok: true,
      modoDatos: DB_MODE,
      mysql: DB_MODE === "real" ? "configurado por variables MYSQL_*" : "mock",
      mongodb: DB_MODE === "real" ? "configurado por MONGODB_URI" : "mock"
    });
    return true;
  }

  return false;
}

function serveStatic(req, res, pathname) {
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.normalize(path.join(PUBLIC_DIR, requestedPath));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath);
    const contentType = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".json": "application/json; charset=utf-8"
    }[ext] || "application/octet-stream";

    res.writeHead(200, { "Content-Type": contentType });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (url.pathname.startsWith("/api/") && await handleApi(req, res, url.pathname)) {
      return;
    }

    serveStatic(req, res, url.pathname);
  } catch (error) {
    console.error(error);
    sendJson(res, { error: error.message }, 500);
  }
});

server.listen(PORT, () => {
  console.log(`Rappi demo disponible en http://localhost:${PORT}`);
  console.log(`Modo de datos: ${DB_MODE === "real" ? "MySQL + MongoDB" : "mock"}`);
});
