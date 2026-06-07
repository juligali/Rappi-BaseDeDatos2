const currency = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0
});

const state = {
  dashboard: null,
  selectedOrderId: null,
  query: "",
  submitting: false
};

const els = {
  orders: document.querySelector("#orders-list"),
  detail: document.querySelector("#order-detail"),
  tracking: document.querySelector("#tracking-grid"),
  summary: document.querySelector("#summary-grid"),
  search: document.querySelector("#search-input"),
  createForm: document.querySelector("#create-order-form"),
  orderMessage: document.querySelector("#order-message"),
  orderUser: document.querySelector("#order-user"),
  orderStore: document.querySelector("#order-store"),
  orderProduct: document.querySelector("#order-product"),
  orderCourier: document.querySelector("#order-courier"),
  orderPayment: document.querySelector("#order-payment"),
  metrics: {
    orders: document.querySelector("#metric-orders"),
    revenue: document.querySelector("#metric-revenue"),
    stores: document.querySelector("#metric-stores"),
    couriers: document.querySelector("#metric-couriers")
  }
};

async function loadDashboard(selectedOrderId = null) {
  const response = await fetch("/api/dashboard");
  state.dashboard = await response.json();
  state.selectedOrderId = selectedOrderId || state.selectedOrderId || state.dashboard.pedidos[0]?.id;
  render();
}

function render() {
  renderMetrics();
  renderCreateOrderForm();
  renderOrders();
  renderDetail();
  renderTracking();
}

function getUniqueById(items) {
  return [...new Map(items.filter(Boolean).map((item) => [item.id, item])).values()];
}

function renderCreateOrderForm() {
  const usuarios = state.dashboard.usuarios || getUniqueById(state.dashboard.pedidos.map((pedido) => pedido.usuario));

  els.orderUser.innerHTML = usuarios
    .map((usuario) => `<option value="${usuario.id}" data-zone="${usuario.zona}">${usuario.nombre}</option>`)
    .join("");
  els.orderStore.innerHTML = state.dashboard.comercios
    .map((comercio) => `<option value="${comercio.id}">${comercio.nombre}</option>`)
    .join("");
  els.orderCourier.innerHTML = state.dashboard.repartidores
    .map((repartidor) => `<option value="${repartidor.id}">${repartidor.nombre}</option>`)
    .join("");
  renderProductOptions();
}

function renderProductOptions() {
  const comercioId = Number(els.orderStore.value || state.dashboard.comercios[0]?.id);
  const productos = state.dashboard.productos.filter((producto) => producto.comercioId === comercioId);

  els.orderProduct.innerHTML = productos.length
    ? productos
      .map((producto) => `<option value="${producto.id}" data-price="${producto.precio}">${producto.nombre} - ${currency.format(producto.precio)}</option>`)
      .join("")
    : "<option value=\"\" data-price=\"0\">Sin productos</option>";
}

function renderMetrics() {
  const resumen = state.dashboard.resumen;
  els.metrics.orders.textContent = resumen.enCurso;
  els.metrics.revenue.textContent = currency.format(resumen.ingresos);
  els.metrics.stores.textContent = resumen.comercios;
  els.metrics.couriers.textContent = resumen.repartidores;
}

function getFilteredOrders() {
  const query = state.query.trim().toLowerCase();
  if (!query) return state.dashboard.pedidos;

  return state.dashboard.pedidos.filter((pedido) => {
    return [
      pedido.usuario.nombre,
      pedido.comercio.nombre,
      pedido.estado,
      pedido.pago,
      String(pedido.id)
    ].some((value) => value.toLowerCase().includes(query));
  });
}

function renderOrders() {
  const pedidos = getFilteredOrders();

  els.orders.innerHTML = pedidos.map((pedido) => `
    <article class="order-card ${pedido.id === state.selectedOrderId ? "active" : ""}" data-order-id="${pedido.id}">
      <span>
        <strong>#${pedido.id} - ${pedido.usuario.nombre}</strong>
        ${pedido.comercio.nombre} · ${pedido.productos.map((item) => item.nombre).join(", ")}
      </span>
      <span class="order-actions">
        <span class="status-pill">${pedido.estado}</span>
        <span class="amount">${currency.format(pedido.total)}</span>
        <button class="delete-order" type="button" data-delete-order-id="${pedido.id}" title="Borrar pedido">Borrar</button>
      </span>
    </article>
  `).join("");
}

function renderDetail() {
  const pedido = state.dashboard.pedidos.find((item) => item.id === state.selectedOrderId);

  if (!pedido) {
    els.detail.innerHTML = "<p class=\"muted\">Seleccioná un pedido para ver el detalle.</p>";
    return;
  }

  els.detail.innerHTML = `
    <h3>Pedido #${pedido.id}</h3>
    <p class="muted">${pedido.comercio.nombre} para ${pedido.usuario.nombre}</p>
    <div class="detail-row"><span>Pago</span><strong>${pedido.pago}</strong></div>
    <div class="detail-row"><span>Total</span><strong>${currency.format(pedido.total)}</strong></div>
    <div class="detail-row"><span>Repartidor</span><strong>${pedido.repartidor.nombre}</strong></div>
    <div class="detail-row"><span>Ubicación</span><strong>${formatLocation(pedido.ubicacion)}</strong></div>
    <h3 style="margin-top:18px">Seguimiento</h3>
    <ul class="timeline">
      ${pedido.seguimiento.map((item) => `<li><strong>${formatTrackingTime(item.hora)}</strong><span>${item.evento}</span></li>`).join("")}
    </ul>
  `;
}

function renderTracking() {
  els.tracking.innerHTML = state.dashboard.pedidos.map((pedido, index) => {
    const x = 22 + (index * 24);
    const y = 30 + (index * 13);
    const ubicacion = pedido.ubicacion || { actualizado: "Sin dato", precisionM: "-" };

    return `
      <article class="tracking-card">
        <h3>#${pedido.id} · ${pedido.repartidor.nombre}</h3>
        <p class="muted">${pedido.estado} hacia ${pedido.usuario.nombre} - ${formatLocation(pedido.ubicacion)}</p>
        <div class="map" aria-label="Mapa simulado del pedido ${pedido.id}">
          <span class="route"></span>
          <span class="pin" style="--x:${x}%; --y:${y}%"></span>
        </div>
        <div class="detail-row"><span>Última actualización</span><strong>${ubicacion.actualizado}</strong></div>
        <div class="detail-row"><span>Destino</span><strong>${formatLocation(pedido.ubicacion)}</strong></div>
        <div class="detail-row"><span>Precisión</span><strong>${ubicacion.precisionM} m</strong></div>
      </article>
    `;
  }).join("");
}

function formatLocation(ubicacion) {
  if (!ubicacion) return "Sin ubicacion";
  return ubicacion.zona || `${ubicacion.lat}, ${ubicacion.lng}`;
}

function formatTrackingTime(value) {
  if (!value) return "";
  if (/^\d{2}:\d{2}$/.test(value)) return value;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".view").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    document.querySelector(`#view-${tab.dataset.view}`).classList.add("active");
    els.summary.hidden = tab.dataset.view === "datos";
  });
});

els.orders.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete-order-id]");
  if (deleteButton) {
    deleteOrder(Number(deleteButton.dataset.deleteOrderId));
    return;
  }

  const card = event.target.closest("[data-order-id]");
  if (!card) return;
  state.selectedOrderId = Number(card.dataset.orderId);
  renderOrders();
  renderDetail();
});

async function deleteOrder(pedidoId) {
  const pedido = state.dashboard.pedidos.find((item) => item.id === pedidoId);
  const label = pedido ? `#${pedido.id} - ${pedido.usuario.nombre}` : `#${pedidoId}`;

  if (!window.confirm(`¿Borrar el pedido ${label}?`)) return;

  try {
    const response = await fetch(`/api/pedidos/${pedidoId}`, { method: "DELETE" });
    const result = await parseApiResponse(response);

    if (!response.ok) {
      throw new Error(result.error || "No se pudo borrar el pedido.");
    }

    if (state.selectedOrderId === pedidoId) {
      state.selectedOrderId = null;
    }

    await loadDashboard();
  } catch (error) {
    els.orderMessage.textContent = "No se pudo borrar el pedido. Recarga la pagina e intenta otra vez.";
  }
}

els.search.addEventListener("input", (event) => {
  state.query = event.target.value;
  renderOrders();
});

els.orderStore.addEventListener("change", () => {
  renderProductOptions();
});

els.createForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (state.submitting) return;

  state.submitting = true;
  els.orderMessage.textContent = "Creando pedido...";

  const selectedProduct = els.orderProduct.selectedOptions[0];
  if (!els.orderProduct.value) {
    els.orderMessage.textContent = "Ese comercio no tiene productos cargados.";
    state.submitting = false;
    return;
  }
  const payload = {
    usuarioId: Number(els.orderUser.value),
    comercioId: Number(els.orderStore.value),
    repartidorId: Number(els.orderCourier.value),
    productoIds: [Number(els.orderProduct.value)],
    total: Number(selectedProduct.dataset.price),
    metodoPago: els.orderPayment.value,
    estado: "Pedido a confirmar",
    zona: els.orderUser.selectedOptions[0].dataset.zone
  };

  try {
    const response = await fetch("/api/pedidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await parseApiResponse(response);

    if (!response.ok) {
      throw new Error(result.error || "No se pudo crear el pedido.");
    }

    els.orderMessage.textContent = `Pedido #${result.pedidoId} creado en MySQL + MongoDB.`;
    state.selectedOrderId = result.pedidoId;
    await loadDashboard(result.pedidoId);
  } catch (error) {
    els.orderMessage.textContent = "No se pudo crear el pedido. Revisa los datos e intenta otra vez.";
  } finally {
    state.submitting = false;
  }
});

async function parseApiResponse(response) {
  const text = await response.text();
  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return { error: "Respuesta no valida del servidor." };
  }
}

loadDashboard().catch(() => {
  document.body.innerHTML = "<main><h1>No se pudo cargar el panel</h1><p>Revisá que el servidor esté iniciado con npm start.</p></main>";
});
