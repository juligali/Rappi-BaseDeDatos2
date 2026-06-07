db = db.getSiblingDB("rappi");

db.ubicaciones_tiempo_real.deleteMany({});
db.historial_seguimiento.deleteMany({});
db.recomendaciones_personalizadas.deleteMany({});

db.ubicaciones_tiempo_real.insertMany([
  { pedidoId: 1001, repartidorId: 2, zona: "Villa Urquiza", lat: -34.5822, lng: -58.4251, precisionM: 12, actualizado: "12:45" },
  { pedidoId: 1002, repartidorId: 1, zona: "Villa Pueyrredon", lat: -34.5645, lng: -58.4547, precisionM: 18, actualizado: "12:43" },
  { pedidoId: 1003, repartidorId: 3, zona: "Recoleta", lat: -34.5897, lng: -58.3974, precisionM: 9, actualizado: "12:44" }
]);

db.historial_seguimiento.insertMany([
  {
    pedidoId: 1001,
    eventos: [
      { hora: "11:35", evento: "Pedido confirmado" },
      { hora: "11:48", evento: "Comercio comenzo la preparacion" },
      { hora: "12:17", evento: "Repartidor retiro el pedido" },
      { hora: "12:45", evento: "En camino al domicilio" }
    ]
  },
  {
    pedidoId: 1002,
    eventos: [
      { hora: "12:10", evento: "Pedido confirmado" },
      { hora: "12:21", evento: "Comercio comenzo la preparacion" }
    ]
  },
  {
    pedidoId: 1003,
    eventos: [
      { hora: "12:28", evento: "Pedido confirmado" },
      { hora: "12:33", evento: "Repartidor asignado" }
    ]
  }
]);

db.recomendaciones_personalizadas.insertMany([
  { usuarioId: 1, productos: ["Combo doble cheddar", "Papas con cheddar", "Helado artesanal"] },
  { usuarioId: 2, productos: ["Roll salmon x12", "Gyozas", "Limonada japonesa"] },
  { usuarioId: 3, productos: ["Canasta desayuno", "Cafe molido", "Yogur griego"] }
]);
