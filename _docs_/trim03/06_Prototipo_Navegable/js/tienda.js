/* =========================================================
   VIKINGOS MASTER - tienda.js
   Catálogo informativo y disponibilidad de stock en tiempo real
   ========================================================= */

let categoriaActiva = 'todos';

function renderCatalogoTienda() {
    const contenedor = document.getElementById('listaProductos');
    if (!contenedor) return;

    const productos = BaseDatos.leer(CLAVES.productos).filter((p) => p.estado);
    const filtrados = categoriaActiva === 'todos'
        ? productos
        : productos.filter((p) => p.categoria === categoriaActiva);

    if (filtrados.length === 0) {
        contenedor.innerHTML = '<div class="col-12 text-center text-secondary py-5">No hay productos en esta categoría.</div>';
        return;
    }

    contenedor.innerHTML = filtrados.map((p) => {
        const stock = Number(p.stock_actual);
        const agotado = stock <= 0;
        const bajo = !agotado && stock <= Number(p.stock_minimo || STOCK_MINIMO);

        let badgeHtml = `<span class="badge badge-status status-available position-absolute top-0 start-0 m-2">Disponible (${stock} uds)</span>`;
        if (agotado) badgeHtml = '<span class="badge badge-status status-out position-absolute top-0 start-0 m-2">Agotado</span>';
        else if (bajo) badgeHtml = `<span class="badge badge-status status-low position-absolute top-0 start-0 m-2">Últimas ${stock} uds</span>`;

        return `
        <div class="col">
            <article class="card service-card product-card h-100">
                ${badgeHtml}
                <img src="${p.imagen || '../img_productos/cera.jpg'}" class="card-img-top" alt="${p.nombre_producto}">
                <div class="card-body d-flex flex-column">
                    <p class="product-category text-capitalize">${p.categoria}</p>
                    <p class="product-name">${p.nombre_producto}</p>
                    <p class="product-price mb-2">${formatoCOP(p.precio_unitario)}</p>
                    <p class="small text-secondary mt-auto mb-0">
                        ${agotado ? 'Sin existencias en barbería' : `Disponibles en local: <strong class="text-white">${stock} unidades</strong>`}
                    </p>
                </div>
            </article>
        </div>`;
    }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
    const filtros = document.getElementById('filtrosProductos');
    if (filtros) {
        filtros.querySelectorAll('.filter-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                filtros.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                categoriaActiva = btn.dataset.filtro;
                renderCatalogoTienda();
            });
        });
    }
    renderCatalogoTienda();
});