CREATE TABLE usuarios (
  id INT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  telefono VARCHAR(40),
  zona VARCHAR(80) NOT NULL
);

CREATE TABLE comercios (
  id INT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  categoria VARCHAR(80) NOT NULL,
  zona VARCHAR(80)
);

CREATE TABLE productos (
  id INT PRIMARY KEY,
  comercio_id INT NOT NULL,
  nombre VARCHAR(140) NOT NULL,
  precio DECIMAL(10, 2) NOT NULL,
  FOREIGN KEY (comercio_id) REFERENCES comercios(id)
);

CREATE TABLE repartidores (
  id INT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  vehiculo VARCHAR(50) NOT NULL,
  estado VARCHAR(50) NOT NULL
);

CREATE TABLE pedidos (
  id INT PRIMARY KEY,
  usuario_id INT NOT NULL,
  comercio_id INT NOT NULL,
  repartidor_id INT,
  total DECIMAL(10, 2) NOT NULL,
  estado VARCHAR(50) NOT NULL,
  creado TIMESTAMP NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  FOREIGN KEY (comercio_id) REFERENCES comercios(id),
  FOREIGN KEY (repartidor_id) REFERENCES repartidores(id)
);

CREATE TABLE pedido_productos (
  pedido_id INT NOT NULL,
  producto_id INT NOT NULL,
  cantidad INT NOT NULL DEFAULT 1,
  PRIMARY KEY (pedido_id, producto_id),
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
  FOREIGN KEY (producto_id) REFERENCES productos(id)
);

CREATE TABLE pagos (
  id INT PRIMARY KEY,
  pedido_id INT NOT NULL,
  metodo VARCHAR(60) NOT NULL,
  estado VARCHAR(50) NOT NULL,
  monto DECIMAL(10, 2) NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
);

CREATE TABLE estados_entrega (
  id INT PRIMARY KEY,
  pedido_id INT NOT NULL,
  estado VARCHAR(50) NOT NULL,
  fecha TIMESTAMP NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
);
