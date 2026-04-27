// ===========================
//  NEXUS PC — ADMIN SCRIPT
//  CRUD de Productos (localStorage)
// ===========================

const STORAGE_KEY = 'nexuspc_productos';

// ---------- DATOS DE EJEMPLO ----------
const productosDefault = [
  {
    id: 1,
    nombre: 'Kingston Fury Beast 16GB DDR5',
    categoria: 'RAM',
    marca: 'Kingston',
    precio: 89.99,
    stock: 24,
    descripcion: 'Módulo DDR5 5200MHz CL36, compatible con Intel XMP 3.0'
  },
  {
    id: 2,
    nombre: 'NVIDIA GeForce RTX 4070',
    categoria: 'Tarjeta de Video',
    marca: 'NVIDIA',
    precio: 599.00,
    stock: 8,
    descripcion: '12GB GDDR6X, DLSS 3, ray tracing de segunda generación'
  },
  {
    id: 3,
    nombre: 'Intel Core i7-14700K',
    categoria: 'Procesador',
    marca: 'Intel',
    precio: 409.00,
    stock: 15,
    descripcion: '20 núcleos (8P+12E), hasta 5.6GHz, socket LGA1700'
  },
  {
    id: 4,
    nombre: 'Corsair Vengeance 32GB DDR5',
    categoria: 'RAM',
    marca: 'Corsair',
    precio: 139.99,
    stock: 3,
    descripcion: 'Kit 2x16GB DDR5 6000MHz, Intel XMP 3.0 / AMD EXPO'
  },
  {
    id: 5,
    nombre: 'AMD Radeon RX 7900 XTX',
    categoria: 'Tarjeta de Video',
    marca: 'AMD',
    precio: 949.00,
    stock: 5,
    descripcion: '24GB GDDR6, FSR 3, DisplayPort 2.1'
  }
];

// ---------- ESTADO GLOBAL ----------
let productos = [];
let nextId = 1;
let deleteTargetId = null;

// ---------- ELEMENTOS DEL DOM ----------
const tbody          = document.getElementById('tbodyProductos');
const emptyState     = document.getElementById('emptyState');
const modalOverlay   = document.getElementById('modalOverlay');
const confirmOverlay = document.getElementById('confirmOverlay');
const modalTitle     = document.getElementById('modalTitle');
const toast          = document.getElementById('toast');
const searchInput    = document.getElementById('searchInput');
const filterCat      = document.getElementById('filterCat');

// Formulario
const inputId          = document.getElementById('productoId');
const inputNombre      = document.getElementById('inputNombre');
const inputCategoria   = document.getElementById('inputCategoria');
const inputMarca       = document.getElementById('inputMarca');
const inputPrecio      = document.getElementById('inputPrecio');
const inputStock       = document.getElementById('inputStock');
const inputDescripcion = document.getElementById('inputDescripcion');

// ---------- INIT ----------
function init() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    productos = JSON.parse(stored);
    nextId = productos.reduce((max, p) => Math.max(max, p.id), 0) + 1;
  } else {
    productos = productosDefault;
    nextId = productos.length + 1;
    guardarStorage();
  }
  renderTabla();
  actualizarStats();
}

// ---------- STORAGE ----------
function guardarStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(productos));
}

// ---------- RENDER TABLA ----------
function renderTabla() {
  const busqueda = searchInput.value.toLowerCase().trim();
  const categoria = filterCat.value;

  const filtrados = productos.filter(p => {
    const matchBusq = !busqueda ||
      p.nombre.toLowerCase().includes(busqueda) ||
      p.marca.toLowerCase().includes(busqueda);
    const matchCat = !categoria || p.categoria === categoria;
    return matchBusq && matchCat;
  });

  tbody.innerHTML = '';

  if (filtrados.length === 0) {
    emptyState.style.display = 'block';
  } else {
    emptyState.style.display = 'none';
    filtrados.forEach((p, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="td-id">#${String(p.id).padStart(3, '0')}</td>
        <td>
          <div class="td-nombre">${escapeHtml(p.nombre)}</div>
          <div class="td-marca">${escapeHtml(p.marca)}</div>
        </td>
        <td>${badgeCategoria(p.categoria)}</td>
        <td class="td-precio">$${Number(p.precio).toFixed(2)}</td>
        <td class="td-stock ${p.stock <= 5 ? 'stock-low' : 'stock-ok'}">${p.stock} uds</td>
        <td>
          <div class="action-btns">
            <button class="btn-icon edit" title="Editar" onclick="abrirEditar(${p.id})">✎</button>
            <button class="btn-icon del"  title="Eliminar" onclick="confirmarEliminar(${p.id})">✕</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }
  actualizarStats();
}

function badgeCategoria(cat) {
  const map = {
    'RAM':             'badge-ram',
    'Tarjeta de Video':'badge-gpu',
    'Procesador':      'badge-cpu'
  };
  return `<span class="badge ${map[cat] || ''}">${cat}</span>`;
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// ---------- STATS ----------
function actualizarStats() {
  document.getElementById('statTotal').textContent = productos.length;
  document.getElementById('statRAM').textContent   = productos.filter(p => p.categoria === 'RAM').length;
  document.getElementById('statGPU').textContent   = productos.filter(p => p.categoria === 'Tarjeta de Video').length;
  document.getElementById('statCPU').textContent   = productos.filter(p => p.categoria === 'Procesador').length;
}

// ---------- ABRIR MODAL NUEVO ----------
function abrirNuevo() {
  modalTitle.textContent = 'Nuevo Producto';
  limpiarForm();
  abrirModal(modalOverlay);
}

// ---------- ABRIR MODAL EDITAR ----------
function abrirEditar(id) {
  const p = productos.find(x => x.id === id);
  if (!p) return;
  modalTitle.textContent = 'Editar Producto';
  inputId.value          = p.id;
  inputNombre.value      = p.nombre;
  inputCategoria.value   = p.categoria;
  inputMarca.value       = p.marca;
  inputPrecio.value      = p.precio;
  inputStock.value       = p.stock;
  inputDescripcion.value = p.descripcion;
  abrirModal(modalOverlay);
}

// ---------- GUARDAR (crear / editar) ----------
function guardarProducto() {
  const nombre      = inputNombre.value.trim();
  const categoria   = inputCategoria.value;
  const marca       = inputMarca.value.trim();
  const precio      = parseFloat(inputPrecio.value);
  const stock       = parseInt(inputStock.value);
  const descripcion = inputDescripcion.value.trim();
  const id          = inputId.value;

  // Validación básica
  if (!nombre) { mostrarToast('El nombre es requerido', 'error'); inputNombre.focus(); return; }
  if (!marca)  { mostrarToast('La marca es requerida', 'error');  inputMarca.focus();  return; }
  if (isNaN(precio) || precio < 0) { mostrarToast('Precio inválido', 'error'); inputPrecio.focus(); return; }
  if (isNaN(stock)  || stock < 0)  { mostrarToast('Stock inválido', 'error');  inputStock.focus();  return; }

  if (id) {
    // Editar
    const idx = productos.findIndex(p => p.id === parseInt(id));
    if (idx !== -1) {
      productos[idx] = { id: parseInt(id), nombre, categoria, marca, precio, stock, descripcion };
      mostrarToast('Producto actualizado correctamente', 'success');
    }
  } else {
    // Crear
    productos.push({ id: nextId++, nombre, categoria, marca, precio, stock, descripcion });
    mostrarToast('Producto agregado correctamente', 'success');
  }

  guardarStorage();
  cerrarModal(modalOverlay);
  renderTabla();
}

// ---------- CONFIRMAR ELIMINAR ----------
function confirmarEliminar(id) {
  deleteTargetId = id;
  abrirModal(confirmOverlay);
}

function eliminarProducto() {
  if (deleteTargetId === null) return;
  productos = productos.filter(p => p.id !== deleteTargetId);
  deleteTargetId = null;
  guardarStorage();
  cerrarModal(confirmOverlay);
  renderTabla();
  mostrarToast('Producto eliminado', 'info');
}

// ---------- MODAL HELPERS ----------
function abrirModal(el) {
  el.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function cerrarModal(el) {
  el.classList.remove('open');
  document.body.style.overflow = '';
}
function limpiarForm() {
  inputId.value = '';
  inputNombre.value = '';
  inputCategoria.value = 'RAM';
  inputMarca.value = '';
  inputPrecio.value = '';
  inputStock.value = '';
  inputDescripcion.value = '';
}

// ---------- TOAST ----------
let toastTimer = null;
function mostrarToast(msg, tipo = 'info') {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.className = `toast ${tipo} show`;
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// ---------- EVENTOS ----------
document.getElementById('btnNuevo').addEventListener('click', abrirNuevo);
document.getElementById('btnGuardar').addEventListener('click', guardarProducto);
document.getElementById('btnCerrarModal').addEventListener('click', () => cerrarModal(modalOverlay));
document.getElementById('btnCancelar').addEventListener('click',    () => cerrarModal(modalOverlay));
document.getElementById('btnConfirmSi').addEventListener('click', eliminarProducto);
document.getElementById('btnConfirmNo').addEventListener('click', () => cerrarModal(confirmOverlay));

// Cerrar modal al hacer clic fuera
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) cerrarModal(modalOverlay); });
confirmOverlay.addEventListener('click', e => { if (e.target === confirmOverlay) cerrarModal(confirmOverlay); });

// Tecla Escape
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    cerrarModal(modalOverlay);
    cerrarModal(confirmOverlay);
  }
});

// Filtros en tiempo real
searchInput.addEventListener('input', renderTabla);
filterCat.addEventListener('change', renderTabla);

// ---------- ARRANCAR ----------
init();