INSERT INTO usuarios (id, nombre, email, telefono, zona) VALUES
  (1, 'Juliana Torres', 'juliana@mail.com', '+54 11 4012-7777', 'Villa Urquiza'),
  (2, 'Mateo Silva', 'mateo@mail.com', '+54 11 5120-8899', 'Villa Pueyrredon'),
  (3, 'Camila Ruiz', 'camila@mail.com', '+54 11 6322-9810', 'Recoleta'),
  (4, 'Lucas Gomez', 'lucas@mail.com', '+54 11 7180-2244', 'Vicente Lopez');

INSERT INTO comercios (id, nombre, categoria, zona) VALUES
  (1, 'Burger Club', 'Hamburguesas', 'Palermo'),
  (2, 'Sushi Norte', 'Sushi', 'Belgrano'),
  (3, 'Market Express', 'Supermercado', 'Recoleta');

INSERT INTO productos (id, comercio_id, nombre, precio) VALUES
  (1, 1, 'Combo doble cheddar', 8900),
  (2, 2, 'Roll salmon x12', 11200),
  (3, 3, 'Canasta desayuno', 7300);

INSERT INTO repartidores (id, nombre, vehiculo, estado) VALUES
  (1, 'Nico Pereyra', 'Moto', 'Disponible'),
  (2, 'Sofi Benitez', 'Bicicleta', 'En entrega'),
  (3, 'Leo Martinez', 'Moto', 'Disponible');

INSERT INTO pedidos (id, usuario_id, comercio_id, repartidor_id, total, estado, creado) VALUES
  (1001, 1, 1, 2, 8900, 'En camino', '2026-06-07 11:35:00'),
  (1002, 2, 2, 1, 11200, 'Preparando', '2026-06-07 12:10:00'),
  (1003, 3, 3, 3, 7300, 'Asignado', '2026-06-07 12:28:00');

INSERT INTO pedido_productos (pedido_id, producto_id, cantidad) VALUES
  (1001, 1, 1),
  (1002, 2, 1),
  (1003, 3, 1);

INSERT INTO pagos (id, pedido_id, metodo, estado, monto) VALUES
  (1, 1001, 'Tarjeta', 'Aprobado', 8900),
  (2, 1002, 'Mercado Pago', 'Aprobado', 11200),
  (3, 1003, 'Efectivo', 'Pendiente', 7300);

INSERT INTO estados_entrega (id, pedido_id, estado, fecha) VALUES
  (1, 1001, 'En camino', '2026-06-07 12:45:00'),
  (2, 1002, 'Preparando', '2026-06-07 12:21:00'),
  (3, 1003, 'Asignado', '2026-06-07 12:33:00');
