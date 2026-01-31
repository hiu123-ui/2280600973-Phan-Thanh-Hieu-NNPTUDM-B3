/**
 * Dashboard Quản Lý Sản Phẩm Nâng Cao - Đã fix lỗi ảnh không hiển thị
 * API: https://api.escuelajs.co/api/v1/products
 */

class ProductDashboard {
    constructor() {
        this.products = [];
        this.filteredProducts = [];
        this.apiUrl = 'https://api.escuelajs.co/api/v1/products';
        
        // Phân trang
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.totalPages = 1;
        
        // Sắp xếp
        this.sortColumn = 'id';
        this.sortOrder = 'asc';
        
        // DOM Elements
        this.loadButton = document.getElementById('load-products');
        this.searchInput = document.getElementById('search-input');
        this.productsBody = document.getElementById('products-body');
        this.loadingElement = document.getElementById('loading');
        this.totalProductsElement = document.getElementById('total-products');
        this.avgPriceElement = document.getElementById('avg-price');
        this.maxPriceElement = document.getElementById('max-price');
        this.minPriceElement = document.getElementById('min-price');
        this.itemsPerPageSelect = document.getElementById('items-per-page-select');
        
        // Pagination
        this.pageStartElement = document.getElementById('page-start');
        this.pageEndElement = document.getElementById('page-end');
        this.totalItemsElement = document.getElementById('total-items');
        this.firstPageButton = document.getElementById('first-page');
        this.prevPageButton = document.getElementById('prev-page');
        this.nextPageButton = document.getElementById('next-page');
        this.lastPageButton = document.getElementById('last-page');
        this.pageNumbersElement = document.getElementById('page-numbers');
        
        // Tooltip
        this.descriptionTooltip = document.getElementById('description-tooltip');
        
        this.init();
    }
    
    init() {
        this.loadButton.addEventListener('click', () => this.loadProducts());
        this.searchInput.addEventListener('input', (e) => this.searchProducts(e.target.value));
        this.itemsPerPageSelect.addEventListener('change', (e) => {
            this.itemsPerPage = parseInt(e.target.value);
            this.currentPage = 1;
            this.renderProducts();
            this.updatePagination();
        });
        
        this.firstPageButton.addEventListener('click', () => this.goToPage(1));
        this.prevPageButton.addEventListener('click', () => this.goToPage(this.currentPage - 1));
        this.nextPageButton.addEventListener('click', () => this.goToPage(this.currentPage + 1));
        this.lastPageButton.addEventListener('click', () => this.goToPage(this.totalPages));
        
        // Tự động load khi mở trang
        this.loadProducts();
    }
    
    async getAllProducts() {
        try {
            this.showLoading(true);
            const response = await fetch(this.apiUrl);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            console.log(`Tải được ${data.length} sản phẩm`);
            return data;
        } catch (error) {
            console.error('Lỗi tải sản phẩm:', error);
            this.showError('Không thể tải dữ liệu từ API. Vui lòng thử lại.');
            return [];
        } finally {
            this.showLoading(false);
        }
    }
    
    async loadProducts() {
        this.products = await this.getAllProducts();
        this.applySorting();
        this.filteredProducts = [...this.products];
        
        if (this.products.length > 0) {
            this.currentPage = 1;
            this.calculateTotalPages();
            this.renderProducts();
            this.updateStats();
            this.updatePagination();
            this.setupSortButtons();
            this.setupDescriptionHover();
        } else {
            this.productsBody.innerHTML = `
                <tr><td colspan="7" style="text-align:center;padding:40px;">
                    <i class="fas fa-exclamation-triangle" style="font-size:2rem;color:#f39c12;"></i><br>
                    <h3>Không có dữ liệu</h3>
                    <p>Không tải được sản phẩm từ API.</p>
                </td></tr>`;
        }
    }
    
    searchProducts(query) {
        const term = query.toLowerCase().trim();
        if (!term) {
            this.filteredProducts = [...this.products];
        } else {
            this.filteredProducts = this.products.filter(p => 
                p.title?.toLowerCase().includes(term) ||
                p.description?.toLowerCase().includes(term) ||
                p.category?.name?.toLowerCase().includes(term)
            );
        }
        this.currentPage = 1;
        this.calculateTotalPages();
        this.renderProducts();
        this.updatePagination();
    }
    
    applySorting() {
        this.products.sort((a, b) => {
            let av, bv;
            switch (this.sortColumn) {
                case 'title': av = a.title?.toLowerCase() || ''; bv = b.title?.toLowerCase() || ''; break;
                case 'price': av = a.price || 0; bv = b.price || 0; break;
                case 'creationAt': av = new Date(a.creationAt).getTime(); bv = new Date(b.creationAt).getTime(); break;
                default: av = a.id || 0; bv = b.id || 0;
            }
            return this.sortOrder === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
        });
    }
    
    setupSortButtons() {
        document.querySelectorAll('.sort-btn').forEach(btn => {
            btn.replaceWith(btn.cloneNode(true));
        });
        
        document.querySelectorAll('.sort-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const col = btn.dataset.column;
                const order = btn.dataset.order;
                
                if (this.sortColumn === col) {
                    this.sortOrder = order === 'asc' ? 'desc' : 'asc';
                } else {
                    this.sortColumn = col;
                    this.sortOrder = order;
                }
                
                document.querySelectorAll('.sort-btn').forEach(b => {
                    b.classList.remove('active');
                    b.innerHTML = '<i class="fas fa-sort"></i>';
                });
                
                btn.classList.add('active');
                btn.innerHTML = `<i class="fas ${this.sortOrder === 'asc' ? 'fa-sort-up' : 'fa-sort-down'}"></i>`;
                btn.dataset.order = this.sortOrder;
                
                this.applySorting();
                this.filteredProducts = [...this.products];
                this.currentPage = 1;
                this.calculateTotalPages();
                this.renderProducts();
                this.updatePagination();
            });
        });
        
        // Khôi phục trạng thái sort hiện tại
        const activeBtn = document.querySelector(`.sort-btn[data-column="${this.sortColumn}"]`);
        if (activeBtn) {
            activeBtn.classList.add('active');
            activeBtn.innerHTML = `<i class="fas ${this.sortOrder === 'asc' ? 'fa-sort-up' : 'fa-sort-down'}"></i>`;
            activeBtn.dataset.order = this.sortOrder;
        }
    }
    
    calculateTotalPages() {
        this.totalPages = Math.ceil(this.filteredProducts.length / this.itemsPerPage) || 1;
    }
    
    getCurrentPageData() {
        const start = (this.currentPage - 1) * this.itemsPerPage;
        return this.filteredProducts.slice(start, start + this.itemsPerPage);
    }
    
    renderProducts() {
        this.productsBody.innerHTML = '';
        const pageData = this.getCurrentPageData();
        
        if (!pageData.length) {
            this.productsBody.innerHTML = `
                <tr><td colspan="7" style="text-align:center;padding:40px;">
                    <i class="fas fa-search" style="font-size:2rem;color:#95a5a6;"></i><br>
                    <h3>Không tìm thấy</h3>
                    <p>Không có sản phẩm nào khớp với tìm kiếm.</p>
                </td></tr>`;
            return;
        }
        
        pageData.forEach(product => {
            const row = document.createElement('tr');
            const created = new Date(product.creationAt).toLocaleDateString('vi-VN');
            
            // ── PHẦN FIX ẢNH ───────────────────────────────────────────────
            let imagesHtml = '<div class="product-images">';
            
            if (product.images && Array.isArray(product.images) && product.images.length > 0) {
                // Lấy tối đa 4 ảnh để tránh nặng trang
                product.images.slice(0, 4).forEach((imgUrl, idx) => {
                    // Clean url & fallback
                    let safeUrl = (typeof imgUrl === 'string' && imgUrl.startsWith('http'))
                        ? imgUrl.trim()
                        : 'https://placehold.co/80x80/cccccc/666666?text=?';
                    
                    // Nếu là link imgur cũ → thay placeholder
                    if (safeUrl.includes('i.imgur.com')) {
                        safeUrl = `https://placehold.co/80x80/ff6b6b/ffffff?text=Imgur+${product.id}-${idx+1}`;
                    }
                    
                    imagesHtml += `
                        <img src="${safeUrl}"
                             alt="${product.title} - ${idx+1}"
                             class="product-img"
                             loading="lazy"
                             onerror="this.src='https://placehold.co/80x80/333/ccc?text=Error';this.onerror=null;"
                             title="Click để xem lớn (nếu có)">
                    `;
                });
                
                if (product.images.length > 4) {
                    imagesHtml += `<div style="font-size:0.8rem;color:#666;align-self:center;">+${product.images.length-4}</div>`;
                }
            } else {
                imagesHtml += '<div class="product-img empty">Không có hình</div>';
            }
            imagesHtml += '</div>';
            // ────────────────────────────────────────────────────────────────
            
            const shortDesc = product.description?.length > 60 
                ? product.description.substring(0, 57) + '...' 
                : product.description || 'Không có mô tả';
            
            row.innerHTML = `
                <td>${product.id || 'N/A'}</td>
                <td>${imagesHtml}</td>
                <td>
                    <div class="product-title">${product.title || 'Không có tên'}</div>
                    <small style="color:#777;">${product.slug || ''}</small>
                </td>
                <td class="product-price">$${Number(product.price || 0).toFixed(2)}</td>
                <td><span class="product-category">${product.category?.name || 'N/A'}</span></td>
                <td class="product-description" data-full-description="${(product.description || '').replace(/"/g, '&quot;')}">
                    ${shortDesc}
                </td>
                <td>${created}</td>
            `;
            
            this.productsBody.appendChild(row);
        });
        
        this.setupDescriptionHover();
    }
    
    setupDescriptionHover() {
        document.querySelectorAll('.product-description').forEach(cell => {
            cell.addEventListener('mouseenter', () => {
                const full = cell.dataset.fullDescription;
                if (!full) return;
                const rect = cell.getBoundingClientRect();
                this.descriptionTooltip.textContent = full;
                this.descriptionTooltip.style.display = 'block';
                this.descriptionTooltip.style.left = `${rect.left + window.scrollX + 15}px`;
                this.descriptionTooltip.style.top = `${rect.top + window.scrollY - this.descriptionTooltip.offsetHeight - 15}px`;
            });
            
            cell.addEventListener('mouseleave', () => {
                this.descriptionTooltip.style.display = 'none';
            });
        });
    }
    
    goToPage(page) {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        this.currentPage = page;
        this.renderProducts();
        this.updatePagination();
        document.querySelector('.table-container').scrollIntoView({behavior: 'smooth'});
    }
    
    updatePagination() {
        const start = (this.currentPage - 1) * this.itemsPerPage + 1;
        const end = Math.min(this.currentPage * this.itemsPerPage, this.filteredProducts.length);
        
        this.pageStartElement.textContent = start.toLocaleString('vi-VN');
        this.pageEndElement.textContent = end.toLocaleString('vi-VN');
        this.totalItemsElement.textContent = this.filteredProducts.length.toLocaleString('vi-VN');
        
        this.firstPageButton.disabled = this.currentPage === 1;
        this.prevPageButton.disabled = this.currentPage === 1;
        this.nextPageButton.disabled = this.currentPage === this.totalPages;
        this.lastPageButton.disabled = this.currentPage === this.totalPages;
        
        this.renderPageNumbers();
    }
    
    renderPageNumbers() {
        this.pageNumbersElement.innerHTML = '';
        const pages = new Set([1, this.totalPages]);
        
        for (let i = Math.max(2, this.currentPage - 2); i <= Math.min(this.totalPages - 1, this.currentPage + 2); i++) {
            pages.add(i);
        }
        
        const sorted = [...pages].sort((a,b)=>a-b);
        let prev = 0;
        
        sorted.forEach(p => {
            if (p > prev + 1) {
                const dot = document.createElement('span');
                dot.textContent = '...';
                dot.style.padding = '8px 4px';
                this.pageNumbersElement.appendChild(dot);
            }
            
            const btn = document.createElement('button');
            btn.className = 'page-number';
            btn.textContent = p;
            if (p === this.currentPage) btn.classList.add('active');
            btn.addEventListener('click', () => this.goToPage(p));
            this.pageNumbersElement.appendChild(btn);
            prev = p;
        });
    }
    
    updateStats() {
        if (!this.products.length) return;
        const total = this.products.length;
        const prices = this.products.map(p => p.price || 0);
        const sum = prices.reduce((a,b)=>a+b,0);
        const avg = sum / total;
        
        this.totalProductsElement.textContent = total.toLocaleString('vi-VN');
        this.avgPriceElement.textContent = `$${avg.toFixed(2)}`;
        this.maxPriceElement.textContent = `$${Math.max(...prices).toFixed(2)}`;
        this.minPriceElement.textContent = `$${Math.min(...prices).toFixed(2)}`;
    }
    
    showLoading(show) {
        if (show) {
            this.loadingElement.classList.add('active');
            this.loadButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang tải...';
            this.loadButton.disabled = true;
        } else {
            this.loadingElement.classList.remove('active');
            this.loadButton.innerHTML = '<i class="fas fa-sync-alt"></i> Tải Sản Phẩm';
            this.loadButton.disabled = false;
        }
    }
    
    showError(msg) {
        const div = document.createElement('div');
        div.style.cssText = `
            position:fixed;top:20px;right:20px;background:#e74c3c;color:white;
            padding:15px 20px;border-radius:8px;z-index:10000;
            box-shadow:0 5px 15px rgba(0,0,0,0.3);animation:slideIn 0.4s;
        `;
        div.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${msg}`;
        document.body.appendChild(div);
        setTimeout(() => {
            div.style.animation = 'slideOut 0.4s';
            setTimeout(() => div.remove(), 400);
        }, 5000);
    }
}

document.addEventListener('DOMContentLoaded', () => new ProductDashboard());

// Animation cho thông báo lỗi
const animStyle = document.createElement('style');
animStyle.textContent = `
@keyframes slideIn { from {transform:translateX(120%);opacity:0} to {transform:translateX(0);opacity:1} }
@keyframes slideOut { from {transform:translateX(0);opacity:1} to {transform:translateX(120%);opacity:0} }
`;
document.head.appendChild(animStyle);