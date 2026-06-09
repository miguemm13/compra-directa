import { getLocalProducts, saveLocalProducts, getActiveSession } from './storage.js';
import { navigateTo } from './ui.js';
import { addToCart } from './cart.js';

export let activeProductId = null;

export function renderLandingProducts() {
    const products = getLocalProducts();
    const featured = [...products].sort((a,b) => b.salesCount - a.salesCount).slice(0,4);
    const grid = document.getElementById('featured-products-grid');
    if (!grid) return;

    grid.innerHTML = featured.map(p => `
        <div class="bg-white dark:bg-darkCard rounded-none border border-slate-200 dark:border-darkBorder flex flex-col justify-between hover:border-slate-300 dark:hover:border-primary transition-colors p-4">
            <div class="flex items-center justify-center h-40 mb-4 bg-transparent">
                <img src="${p.image}" onclick="window.cd.navigateTo('product-detail', ${p.id})" class="max-h-full max-w-full object-contain cursor-pointer drop-shadow-sm hover:scale-105 transition-transform duration-300">
            </div>
            <h4 class="font-medium text-sm truncate text-slate-800 dark:text-slate-200">${p.title}</h4>
            <p class="text-sm font-semibold text-primary mt-1">$${p.price.toFixed(2)}</p>
            <button onclick="window.cd.addToCart(${p.id})" class="w-full bg-slate-900 hover:bg-slate-800 dark:bg-primary dark:hover:bg-primaryHover text-white font-medium text-xs py-2 mt-4 cursor-pointer transition-colors uppercase tracking-wider">Añadir al Carrito</button>
        </div>
    `).join('');
}

export function renderShopProducts() {
    const products = getLocalProducts();
    const select = document.getElementById('category-filter');
    if (select && select.innerHTML === '') {
        const categories = ['all', ...new Set(products.map(p => p.category))];
        select.innerHTML = categories.map(c => `<option value="${c}">${c === 'all' ? 'Todas' : c}</option>`).join('');
    }
    filterProducts();
}

export function filterProducts() {
    const query = document.getElementById('search-input').value.toLowerCase();
    const category = document.getElementById('category-filter').value;
    const maxPrice = parseFloat(document.getElementById('price-filter').value) || Infinity;
    const products = getLocalProducts();

    const filtered = products.filter(p => {
        return p.title.toLowerCase().includes(query) && 
               (category === 'all' || p.category === category) && 
               (p.price <= maxPrice);
    });

    const grid = document.getElementById('shop-products-grid');
    if (!grid) return;

    grid.innerHTML = filtered.map(p => `
        <div class="bg-white dark:bg-darkCard rounded-none border border-slate-200 dark:border-darkBorder flex flex-col justify-between hover:border-slate-300 dark:hover:border-primary transition-colors p-5">
            <div class="flex items-center justify-center h-48 mb-4">
                <img src="${p.image}" onclick="window.cd.navigateTo('product-detail', ${p.id})" class="max-h-full max-w-full object-contain cursor-pointer drop-shadow-sm hover:scale-105 transition-transform duration-300">
            </div>
            <div>
                <p class="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1">${p.category}</p>
                <h4 class="font-medium text-sm truncate cursor-pointer text-slate-900 dark:text-slate-100" onclick="window.cd.navigateTo('product-detail', ${p.id})">${p.title}</h4>
                <p class="text-lg font-semibold text-primary mt-2">$${p.price.toFixed(2)}</p>
            </div>
            <div class="grid grid-cols-2 gap-2 mt-4">
                <button onclick="window.cd.addToCart(${p.id})" class="bg-slate-900 hover:bg-slate-800 dark:bg-primary dark:hover:bg-primaryHover text-white font-medium text-[10px] py-2 uppercase tracking-wider cursor-pointer transition-colors">Comprar</button>
                <button onclick="window.cd.navigateTo('product-detail', ${p.id})" class="bg-transparent border border-slate-900 dark:border-primary text-slate-900 dark:text-primary hover:bg-slate-50 dark:hover:bg-primary/10 font-medium text-[10px] py-2 uppercase tracking-wider cursor-pointer transition-colors">Detalles</button>
            </div>
        </div>
    `).join('');
}

export function renderProductDetail(id) {
    activeProductId = id;
    const p = getLocalProducts().find(prod => prod.id === id);
    if (!p) return;

    document.getElementById('detail-img').src = p.image;
    document.getElementById('detail-category').textContent = p.category;
    document.getElementById('detail-title').textContent = p.title;
    document.getElementById('detail-price').textContent = `$${p.price.toFixed(2)}`;
    document.getElementById('detail-add-btn').onclick = () => addToCart(p.id);

    const totalStars = p.reviews.reduce((acc, r) => acc + parseInt(r.stars), 0);
    const avg = p.reviews.length ? (totalStars / p.reviews.length).toFixed(1) : "0.0";
    document.getElementById('detail-stars-avg').innerHTML = `<span class="text-primary">★</span> ${avg} <span class="text-slate-400 font-normal ml-1">(${p.reviews.length} valoraciones)</span>`;

    const list = document.getElementById('reviews-list');
    if (p.reviews.length === 0) {
        list.innerHTML = `<p class="text-slate-400 text-sm italic">Aún no hay opiniones de este artículo.</p>`;
    } else {
        list.innerHTML = p.reviews.map(r => `
            <div class="py-3 border-b border-slate-100 dark:border-darkBorder last:border-0">
                <div class="flex justify-between items-center mb-1">
                    <span class="text-sm font-semibold text-slate-800 dark:text-slate-200">${r.user}</span>
                    <span class="text-primary text-sm">${"★".repeat(r.stars)}</span>
                </div>
                <p class="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">${r.comment}</p>
            </div>
        `).join('');
    }
}

export function initCatalogEvents() {
    document.getElementById('review-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const session = getActiveSession();
        const stars = parseInt(document.getElementById('review-stars').value);
        const comment = document.getElementById('review-comment').value;

        let products = getLocalProducts();
        const index = products.findIndex(p => p.id === activeProductId);

        if (index !== -1) {
            const newUser = session ? session.name : "Invitado";
            products[index].reviews.push({ stars, user: newUser, comment });
            saveLocalProducts(products);
            document.getElementById('review-comment').value = '';
            renderProductDetail(activeProductId);
        }
    });

    // Enlazar inputs de búsqueda al DOM globalmente no es necesario aquí si lo hacemos en window.cd, pero agreguemos listeners locales
    const searchInput = document.getElementById('search-input');
    const categoryFilter = document.getElementById('category-filter');
    const priceFilter = document.getElementById('price-filter');
    
    if(searchInput) searchInput.addEventListener('input', filterProducts);
    if(categoryFilter) categoryFilter.addEventListener('change', filterProducts);
    if(priceFilter) priceFilter.addEventListener('input', filterProducts);
}
