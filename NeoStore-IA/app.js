/**
 * ==========================================================================
 * ARCHIVO DE LÓGICA DE NEGOCIO Y CONSUMO (app.js)
 * Desarrollado con ES6+ de forma modular y estructurada con Fetch API.
 * ==========================================================================
 */

// --- CONSTANTES DE ENDPOINTS DE LA API ---
const API_URL_PRODUCTS = 'https://fakestoreapi.com/products';
const API_URL_CATEGORIES = 'https://fakestoreapi.com/products/categories';

// --- ESTADOS DE LA APLICACIÓN (IN-MEMORY STATE) ---
let productsState = [];       // Estado de catálogo completo de productos
let categoriesState = [];     // Listado de categorías de la tienda
let filteredProducts = [];    // Colección filtrada para renderizado
let cartState = [];           // Estado local de ítems en el carrito de compras

// --- CONFIGURACIÓN DE FILTROS Y PAGINACIÓN ---
let selectedCategory = null;
let searchQuery = "";
let sortBy = "default";
let currentPage = 1;
const ITEMS_PER_PAGE = 8;     // Cantidad de productos por página para paginador

// --- INICIALIZADOR DE EVENTOS DE CARGA ---
window.addEventListener('DOMContentLoaded', () => {
    initializeSkeletonLoader();
    initTheme();
    initCartFromLocalStorage();
    fetchInitialData();
});

// Inicialización de la animación Skeleton de productos en espera del Fetch
function initializeSkeletonLoader() {
    const template = document.getElementById('skeleton-template');
    const loaderContainer = document.getElementById('products-loader');
    if (template && loaderContainer) {
        for (let i = 0; i < 8; i++) {
            const clone = template.content.cloneNode(true);
            loaderContainer.appendChild(clone);
        }
    }
}

// --- CONSUMO ASÍNCRONO DE FAKE STORE API ---
async function fetchInitialData() {
    showLoaders(true);
    hideError();

    try {
        // Ejecución en paralelo con control de timeout
        const [productsRes, categoriesRes] = await Promise.all([
            fetchWithTimeout(API_URL_PRODUCTS),
            fetchWithTimeout(API_URL_CATEGORIES)
        ]);

        if (!productsRes.ok || !categoriesRes.ok) {
            throw new Error("Respuesta no exitosa de los servidores");
        }

        productsState = await productsRes.json();
        categoriesState = await categoriesRes.json();
        filteredProducts = [...productsState];

        renderCategories();
        applyFiltersAndRender();
        showLoaders(false);
    } catch (error) {
        console.error("No se pudo obtener la información de la tienda:", error);
        showLoaders(false);
        showError();
    }
}

// Envoltura de Fetch para controlar tiempos excesivos de respuesta (Timeout)
async function fetchWithTimeout(url, options = {}, timeout = 8000) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    const response = await fetch(url, {
        ...options,
        signal: controller.signal
    });
    clearTimeout(id);
    return response;
}

// --- CONTROLADORES DE ELEMENTOS DEL DOM (LOADERS & ERRORES) ---
function showLoaders(show) {
    const productsLoader = document.getElementById('products-loader');
    const categoriesLoader = document.getElementById('categories-loader');
    const productsGrid = document.getElementById('products-grid');
    const categoriesContainer = document.getElementById('categories-container');
    const paginationContainer = document.getElementById('pagination-container');

    if (show) {
        productsLoader?.classList.remove('hidden');
        categoriesLoader?.classList.remove('hidden');
        productsGrid?.classList.add('hidden');
        categoriesContainer?.classList.add('hidden');
        paginationContainer?.classList.add('hidden');
    } else {
        productsLoader?.classList.add('hidden');
        categoriesLoader?.classList.add('hidden');
        productsGrid?.classList.remove('hidden');
        categoriesContainer?.classList.remove('hidden');
        paginationContainer?.classList.remove('hidden');
    }
}

function showError() {
    document.getElementById('error-banner')?.classList.remove('hidden');
    document.getElementById('pagination-container')?.classList.add('hidden');
}

function hideError() {
    document.getElementById('error-banner')?.classList.add('hidden');
}

// --- RENDERIZACIÓN DE INTERFAZ DINÁMICA ---

// Categorías
function renderCategories() {
    const container = document.getElementById('categories-container');
    if (!container) return;
    container.innerHTML = "";

    // Botón de filtro 'Todos'
    const allBtn = document.createElement('button');
    allBtn.id = "cat-all";
    allBtn.className = "px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl border border-indigo-600 bg-indigo-600 text-white transition-all duration-200 shadow-sm shadow-indigo-500/10";
    allBtn.innerText = "Todos";
    allBtn.onclick = () => selectCategory(null);
    container.appendChild(allBtn);

    // Botones de categorías dinámicas de la API
    categoriesState.forEach(cat => {
        const btn = document.createElement('button');
        btn.id = `cat-${cat.replace(/\s+/g, '-')}`;
        btn.className = "px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl border border-slate-200 dark:border-gray-800 text-slate-600 dark:text-gray-300 bg-white dark:bg-gray-900 hover:bg-slate-50 dark:hover:bg-gray-800/80 transition-all duration-200";
        btn.innerText = cat;
        btn.onclick = () => selectCategory(cat);
        container.appendChild(btn);
    });
}

// Grilla de Productos
function renderProductsGrid() {
    const grid = document.getElementById('products-grid');
    if (!grid) return;
    grid.innerHTML = "";

    if (filteredProducts.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full flex flex-col items-center justify-center p-12 text-center">
                <svg class="w-16 h-16 text-slate-300 dark:text-gray-700 mb-4 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <h4 class="text-base font-bold text-slate-800 dark:text-gray-100">Sin coincidencias</h4>
                <p class="text-xs text-slate-400 dark:text-slate-500 mt-1">Prueba refinando la categoría o modificando la búsqueda.</p>
            </div>
        `;
        document.getElementById('pagination-container')?.classList.add('hidden');
        return;
    }

    document.getElementById('pagination-container')?.classList.remove('hidden');

    // Cálculos de segmentación de páginas
    const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIdx = startIdx + ITEMS_PER_PAGE;
    const pageProducts = filteredProducts.slice(startIdx, endIdx);

    pageProducts.forEach(prod => {
        const shortTitle = prod.title.length > 42 ? prod.title.substring(0, 40) + "..." : prod.title;

        const card = document.createElement('div');
        card.className = "bg-white dark:bg-gray-900 rounded-3xl p-5 border border-slate-200/40 dark:border-gray-800/80 flex flex-col justify-between hover:shadow-xl dark:hover:shadow-indigo-500/5 hover:-translate-y-1 transition-all duration-300 group";
        
        card.innerHTML = `
            <div class="space-y-4">
                <div class="relative aspect-square bg-white rounded-2xl p-4 flex items-center justify-center overflow-hidden border border-slate-100 dark:border-slate-800/20">
                    <img src="${prod.image}" alt="${prod.title}" class="max-h-36 max-w-full object-contain transition-transform duration-300 group-hover:scale-105" loading="lazy">
                    <span class="absolute top-2 left-2 bg-slate-50/90 dark:bg-gray-950/90 text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 px-2 py-1 rounded-md">
                        ${prod.category}
                    </span>
                </div>

                <div class="space-y-1.5">
                    <div class="flex items-center gap-1 text-[11px] font-semibold text-amber-500">
                        <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                        </svg>
                        <span>${prod.rating ? prod.rating.rate : '4.5'}</span>
                    </div>
                    <h3 class="text-sm font-bold text-slate-800 dark:text-gray-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors duration-150 line-clamp-2 h-10 leading-snug" title="${prod.title}">
                        ${shortTitle}
                    </h3>
                </div>
            </div>

            <div class="flex items-center justify-between pt-4 mt-4 border-t border-slate-100 dark:border-gray-800">
                <span class="text-lg font-extrabold text-slate-900 dark:text-white">
                    $${prod.price.toFixed(2)}
                </span>
                
                <div class="flex gap-1">
                    <button onclick="openDetailModal(${prod.id})" class="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-slate-600 dark:text-gray-300 rounded-xl transition-colors duration-150" title="Ver Detalle">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                        </svg>
                    </button>
                    <button onclick="addProductToCart(${prod.id})" class="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all duration-150 shadow-md shadow-indigo-600/10 active:scale-95" title="Añadir al Carrito">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });

    renderPagination();
}

// Paginación
function renderPagination() {
    const paginationButtons = document.getElementById('pagination-buttons');
    const pagStart = document.getElementById('pag-start');
    const pagEnd = document.getElementById('pag-end');
    const pagTotal = document.getElementById('pag-total');

    if (!paginationButtons) return;
    paginationButtons.innerHTML = "";

    const totalProducts = filteredProducts.length;
    const totalPages = Math.ceil(totalProducts / ITEMS_PER_PAGE);

    if (totalPages <= 1) {
        document.getElementById('pagination-container')?.classList.add('hidden');
        return;
    }

    document.getElementById('pagination-container')?.classList.remove('hidden');

    const currentStart = ((currentPage - 1) * ITEMS_PER_PAGE) + 1;
    const currentEnd = Math.min(currentPage * ITEMS_PER_PAGE, totalProducts);

    if (pagStart) pagStart.innerText = currentStart;
    if (pagEnd) pagEnd.innerText = currentEnd;
    if (pagTotal) pagTotal.innerText = totalProducts;

    // Botón Página Anterior
    const prevBtn = document.createElement('button');
    prevBtn.className = `p-2 rounded-xl border border-slate-200 dark:border-gray-800 text-slate-600 dark:text-gray-300 bg-white dark:bg-gray-900 ${currentPage === 1 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-slate-50 dark:hover:bg-gray-800'}`;
    prevBtn.innerHTML = `
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
        </svg>
    `;
    prevBtn.disabled = currentPage === 1;
    prevBtn.onclick = () => changePage(currentPage - 1);
    paginationButtons.appendChild(prevBtn);

    // Listado numérico de páginas
    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement('button');
        const isActive = i === currentPage;
        btn.className = `px-3 py-1.5 text-xs font-bold rounded-xl transition-all duration-150 ${isActive ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/10' : 'border border-slate-200 dark:border-gray-800 text-slate-600 dark:text-gray-300 bg-white dark:bg-gray-900 hover:bg-slate-50 dark:hover:bg-gray-800'}`;
        btn.innerText = i;
        btn.onclick = () => changePage(i);
        paginationButtons.appendChild(btn);
    }

    // Botón Siguiente Página
    const nextBtn = document.createElement('button');
    nextBtn.className = `p-2 rounded-xl border border-slate-200 dark:border-gray-800 text-slate-600 dark:text-gray-300 bg-white dark:bg-gray-900 ${currentPage === totalPages ? 'opacity-40 cursor-not-allowed' : 'hover:bg-slate-50 dark:hover:bg-gray-800'}`;
    nextBtn.innerHTML = `
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
        </svg>
    `;
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.onclick = () => changePage(currentPage + 1);
    paginationButtons.appendChild(nextBtn);
}

// --- FILTROS, ORDENAMIENTO Y BÚSQUEDA ---

function applyFiltersAndRender() {
    let result = [...productsState];

    // 1. Filtrado de Categoría activa
    if (selectedCategory) {
        result = result.filter(prod => prod.category === selectedCategory);
        const indicator = document.getElementById('active-category-indicator');
        if (indicator) indicator.innerText = selectedCategory;
    } else {
        const indicator = document.getElementById('active-category-indicator');
        if (indicator) indicator.innerText = "Todos los productos";
    }

    // 2. Filtro de barra de búsqueda (Búsqueda por título)
    if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase().trim();
        result = result.filter(prod => prod.title.toLowerCase().includes(q));
        
        const banner = document.getElementById('search-results-banner');
        const count = document.getElementById('results-count');
        if (banner) banner.classList.remove('hidden');
        if (count) count.innerText = result.length;
    } else {
        document.getElementById('search-results-banner')?.classList.add('hidden');
    }

    // 3. Criterios de ordenamiento
    if (sortBy === "price-asc") {
        result.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
        result.sort((a, b) => b.price - a.price);
    } else if (sortBy === "rating") {
        result.sort((a, b) => (b.rating ? b.rating.rate : 0) - (a.rating ? a.rating.rate : 0));
    }

    filteredProducts = result;
    renderProductsGrid();
}

function selectCategory(category) {
    selectedCategory = category;
    currentPage = 1;

    const container = document.getElementById('categories-container');
    if (container) {
        const buttons = container.getElementsByTagName('button');
        for (let btn of buttons) {
            if (btn.id === 'cat-all' && category === null) {
                btn.className = "px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl border border-indigo-600 bg-indigo-600 text-white transition-all duration-200 shadow-sm shadow-indigo-500/10";
            } else if (btn.id === `cat-${(category || '').replace(/\s+/g, '-')}`) {
                btn.className = "px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl border border-indigo-600 bg-indigo-600 text-white transition-all duration-200 shadow-sm shadow-indigo-500/10";
            } else {
                btn.className = "px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl border border-slate-200 dark:border-gray-800 text-slate-600 dark:text-gray-300 bg-white dark:bg-gray-900 hover:bg-slate-50 dark:hover:bg-gray-800/80 transition-all duration-200";
            }
        }
    }

    applyFiltersAndRender();
}

function handleSearch() {
    const input = document.getElementById('search-input');
    const clearBtn = document.getElementById('clear-search');
    if (!input) return;

    searchQuery = input.value;
    currentPage = 1;

    if (searchQuery.length > 0) {
        clearBtn?.classList.remove('hidden');
    } else {
        clearBtn?.classList.add('hidden');
    }

    applyFiltersAndRender();
}

function clearSearchInput() {
    const input = document.getElementById('search-input');
    if (input) input.value = "";
    searchQuery = "";
    document.getElementById('clear-search')?.classList.add('hidden');
    applyFiltersAndRender();
}

function handleSort() {
    const select = document.getElementById('sort-select');
    if (select) sortBy = select.value;
    applyFiltersAndRender();
}

function changePage(page) {
    currentPage = page;
    renderProductsGrid();
    document.getElementById('search-input')?.scrollIntoView({ behavior: 'smooth', block: 'end' });
}

function resetFilters() {
    clearSearchInput();
    selectCategory(null);
    const select = document.getElementById('sort-select');
    if (select) select.value = "default";
    sortBy = "default";
    currentPage = 1;
    applyFiltersAndRender();
}

// --- CONTROLADOR DE MODALES DE DETALLE ---
function openDetailModal(id) {
    const product = productsState.find(p => p.id === id);
    if (!product) return;

    const modal = document.getElementById('detail-modal');
    const modalBody = document.getElementById('modal-body');

    // Seteo de los datos obtenidos en la interfaz del modal
    const modalImg = document.getElementById('modal-product-image');
    if (modalImg) {
        modalImg.src = product.image;
        modalImg.alt = product.title;
    }
    const modalCat = document.getElementById('modal-product-category');
    if (modalCat) modalCat.innerText = product.category;
    const modalTitle = document.getElementById('modal-product-title');
    if (modalTitle) modalTitle.innerText = product.title;
    const modalDesc = document.getElementById('modal-product-description');
    if (modalDesc) modalDesc.innerText = product.description;
    const modalPrice = document.getElementById('modal-product-price');
    if (modalPrice) modalPrice.innerText = `$${product.price.toFixed(2)}`;

    // Estrellas de Calificación
    const starsContainer = document.getElementById('modal-product-stars');
    if (starsContainer) {
        starsContainer.innerHTML = "";
        const rate = product.rating ? Math.round(product.rating.rate) : 5;
        for (let i = 1; i <= 5; i++) {
            const isGold = i <= rate;
            starsContainer.innerHTML += `
                <svg class="w-4 h-4 ${isGold ? 'text-amber-400' : 'text-slate-300 dark:text-gray-700'} fill-current" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                </svg>
            `;
        }
    }
    const modalRating = document.getElementById('modal-product-rating');
    if (modalRating) {
        modalRating.innerText = `${product.rating ? product.rating.rate : '4.5'} (${product.rating ? product.rating.count : '100'} reviews)`;
    }

    // Configurar acción del botón Agregar al Carrito en el Modal
    const addBtn = document.getElementById('modal-add-button');
    if (addBtn) {
        addBtn.onclick = () => {
            addProductToCart(product.id);
            closeDetailModal();
        };
    }

    modal?.classList.remove('hidden');
    setTimeout(() => {
        modalBody?.classList.remove('scale-95', 'opacity-0');
        modalBody?.classList.add('scale-100', 'opacity-100');
    }, 10);

    document.body.classList.add('overflow-hidden');
}

function closeDetailModal() {
    const modal = document.getElementById('detail-modal');
    const modalBody = document.getElementById('modal-body');

    modalBody?.classList.remove('scale-100', 'opacity-100');
    modalBody?.classList.add('scale-95', 'opacity-0');

    setTimeout(() => {
        modal?.classList.add('hidden');
        document.body.classList.remove('overflow-hidden');
    }, 300);
}

// --- CARRITO DE COMPRAS CON PERSISTENCIA EN LOCALSTORAGE ---

function toggleCart() {
    const sidebar = document.getElementById('cart-sidebar');
    const backdrop = document.getElementById('cart-backdrop');
    const panel = document.getElementById('cart-panel');

    if (!sidebar || !backdrop || !panel) return;

    if (sidebar.classList.contains('pointer-events-none')) {
        // Mostrar
        sidebar.classList.remove('pointer-events-none');
        backdrop.classList.remove('pointer-events-none', 'opacity-0');
        backdrop.classList.add('opacity-100');
        panel.classList.remove('translate-x-full');
    } else {
        // Ocultar con transición suave
        backdrop.classList.remove('opacity-100');
        backdrop.classList.add('opacity-0', 'pointer-events-none');
        panel.classList.add('translate-x-full');
        setTimeout(() => {
            sidebar.classList.add('pointer-events-none');
        }, 300);
    }
}

function addProductToCart(id) {
    const product = productsState.find(p => p.id === id);
    if (!product) return;

    const existingItem = cartState.find(item => item.product.id === id);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cartState.push({
            product: product,
            quantity: 1
        });
    }

    saveCartToLocalStorage();
    renderCartUI();
    updateCartBadge();
    showToast(`"${product.title.substring(0, 20)}..." se sumó al carrito!`);
}

function changeCartQuantity(id, amount) {
    const item = cartState.find(item => item.product.id === id);
    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cartState = cartState.filter(i => i.product.id !== id);
        showToast("Producto eliminado del carrito.");
    }

    saveCartToLocalStorage();
    renderCartUI();
    updateCartBadge();
}

function saveCartToLocalStorage() {
    localStorage.setItem('neostore_cart', JSON.stringify(cartState));
}

function initCartFromLocalStorage() {
    const stored = localStorage.getItem('neostore_cart');
    if (stored) {
        try {
            cartState = JSON.parse(stored);
        } catch (error) {
            cartState = [];
        }
    }
    renderCartUI();
    updateCartBadge();
}

function updateCartBadge() {
    const badge = document.getElementById('cart-count-badge');
    if (!badge) return;
    const totalCount = cartState.reduce((acc, item) => acc + item.quantity, 0);
    badge.innerText = totalCount;

    badge.classList.remove('scale-100');
    badge.classList.add('scale-125');
    setTimeout(() => {
        badge.classList.remove('scale-125');
        badge.classList.add('scale-100');
    }, 200);
}

function renderCartUI() {
    const container = document.getElementById('cart-items-container');
    const subtotalLabel = document.getElementById('cart-subtotal-price');
    const totalLabel = document.getElementById('cart-total-price');

    if (!container) return;
    container.innerHTML = "";

    if (cartState.length === 0) {
        container.innerHTML = `
            <div class="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div class="p-4 bg-slate-50 dark:bg-gray-800 rounded-full text-slate-400">
                    <svg class="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/>
                    </svg>
                </div>
                <h4 class="text-sm font-bold text-slate-800 dark:text-gray-100">Tu carrito está vacío</h4>
                <p class="text-xs text-slate-400 dark:text-slate-500">Agrega productos para iniciar tu pedido.</p>
            </div>
        `;
        if (subtotalLabel) subtotalLabel.innerText = "$0.00";
        if (totalLabel) totalLabel.innerText = "$0.00";
        return;
    }

    let totalAcc = 0;

    cartState.forEach(item => {
        const subtotal = item.product.price * item.quantity;
        totalAcc += subtotal;

        const itemDiv = document.createElement('div');
        itemDiv.className = "flex gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-gray-800/40 border border-slate-100 dark:border-gray-800/80 items-center justify-between";
        itemDiv.innerHTML = `
            <div class="flex items-center gap-3">
                <div class="w-14 h-14 bg-white p-2 rounded-xl flex items-center justify-center border border-slate-100 dark:border-slate-800/20">
                    <img src="${item.product.image}" alt="${item.product.title}" class="max-h-full max-w-full object-contain">
                </div>
                <div>
                    <h4 class="text-xs font-bold text-slate-800 dark:text-gray-200 line-clamp-1 w-40" title="${item.product.title}">
                        ${item.product.title}
                    </h4>
                    <span class="block text-xs font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
                        $${item.product.price.toFixed(2)}
                    </span>
                </div>
            </div>

            <div class="flex items-center gap-2.5">
                <button onclick="changeCartQuantity(${item.product.id}, -1)" class="w-7 h-7 flex items-center justify-center bg-white dark:bg-gray-800 hover:bg-slate-100 rounded-lg border border-slate-200 dark:border-gray-700 text-xs font-bold transition-colors">
                    -
                </button>
                <span class="text-xs font-bold text-slate-800 dark:text-white w-4 text-center">
                    ${item.quantity}
                </span>
                <button onclick="changeCartQuantity(${item.product.id}, 1)" class="w-7 h-7 flex items-center justify-center bg-white dark:bg-gray-800 hover:bg-slate-100 rounded-lg border border-slate-200 dark:border-gray-700 text-xs font-bold transition-colors">
                    +
                </button>
            </div>
        `;
        container.appendChild(itemDiv);
    });

    if (subtotalLabel) subtotalLabel.innerText = `$${totalAcc.toFixed(2)}`;
    if (totalLabel) totalLabel.innerText = `$${totalAcc.toFixed(2)}`;
}

function simulateCheckout() {
    if (cartState.length === 0) {
        showToast("Agrega productos antes de realizar la compra.", "error");
        return;
    }

    cartState = [];
    saveCartToLocalStorage();
    renderCartUI();
    updateCartBadge();
    toggleCart();

    showToast("🎉 ¡Pedido completado de forma simulada! Éxito.");
}

// --- NOTIFICACIONES TOAST SISTEMA ---
function showToast(message, type = "success") {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = "flex items-center gap-3 p-4 rounded-2xl shadow-xl border text-sm font-semibold transition-all duration-300 transform translate-y-2 opacity-0";
    
    if (type === "success") {
        toast.classList.add('bg-white', 'dark:bg-gray-900', 'text-slate-800', 'dark:text-white', 'border-indigo-100', 'dark:border-indigo-950');
        toast.innerHTML = `
            <div class="p-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-lg">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                </svg>
            </div>
            <span>${message}</span>
        `;
    } else {
        toast.classList.add('bg-red-50', 'dark:bg-red-950/20', 'text-red-800', 'dark:text-red-200', 'border-red-100', 'dark:border-red-900/30');
        toast.innerHTML = `
            <div class="p-1.5 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                </svg>
            </div>
            <span>${message}</span>
        `;
    }

    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.remove('translate-y-2', 'opacity-0');
    }, 10);

    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-1');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3500);
}

// --- SOPORTE DEL MODO OSCURO (DARK MODE) ---
function initTheme() {
    const savedTheme = localStorage.getItem('neostore_theme');
    const sunIcon = document.getElementById('sun-icon');
    const moonIcon = document.getElementById('moon-icon');

    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
        sunIcon?.classList.remove('hidden');
        moonIcon?.classList.add('hidden');
    } else {
        document.documentElement.classList.remove('dark');
        sunIcon?.classList.add('hidden');
        moonIcon?.classList.remove('hidden');
    }
}

function toggleDarkMode() {
    const sunIcon = document.getElementById('sun-icon');
    const moonIcon = document.getElementById('moon-icon');

    if (document.documentElement.classList.contains('dark')) {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('neostore_theme', 'light');
        sunIcon?.classList.add('hidden');
        moonIcon?.classList.remove('hidden');
        showToast("Modo claro activado ☀️");
    } else {
        document.documentElement.classList.add('dark');
        localStorage.setItem('neostore_theme', 'dark');
        sunIcon?.classList.remove('hidden');
        moonIcon?.classList.add('hidden');
        showToast("Modo oscuro activado 🌙");
    }
}