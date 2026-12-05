const API = '/api/v1/products';

const $ = id => document.getElementById(id);

const form = $('productForm');
const productIdInput = $('productId');
const productNameInput = $('productName');
const categoryInput = $('category');
const priceInput = $('price');
const quantityInput = $('quantity');

const formTitle = $('formTitle');
const saveBtn = $('saveBtn');
const productTableBody = $('productTableBody');
const reportTitle = $('reportTitle');
const totalProducts = $('totalProducts');
const alertBox = $('alertBox');

let productModal = null;
let currentProducts = [];
let catalog = [];
let activeReport = null;

const deletingProducts = new Set();

// ==========================================
// INITIALIZE APPLICATION
// ==========================================

function initialize() {

    productModal = new bootstrap.Modal($('productModal'));

    // Automatically generated Product ID
    productIdInput.readOnly = true;

    // Product Name restrictions
    productNameInput.pattern = '[A-Za-z ]+';
    productNameInput.maxLength = 100;
    productNameInput.required = true;

    // Quantity restrictions
    quantityInput.min = '0';
    quantityInput.max = '100';
    quantityInput.step = '1';
    quantityInput.required = true;

    // Price restrictions
    priceInput.min = '0.01';
    priceInput.max = '99999999.99';
    priceInput.step = '0.01';
    priceInput.required = true;

    categoryInput.required = true;

    resetForm();
    setupValidation();
    setupEvents();

    loadProducts();
}

// ==========================================
// EVENT LISTENERS
// ==========================================

function setupEvents() {

    $('addBtn').addEventListener('click', () => {

        resetForm();
        productModal.show();

    });

    form.addEventListener('submit', saveProduct);

    $('cancelEditBtn')?.addEventListener('click', resetForm);

    $('sortQuantity').addEventListener(
        'change', displayProducts
    );

    $('searchProducts').addEventListener(
        'input', displayProducts
    );

    // Edit and Delete buttons

    productTableBody.addEventListener('click', e => {

        const editBtn = e.target.closest('[data-edit-id]');

        if (editBtn) {

            editProduct(Number(editBtn.dataset.editId));
            return;

        }

        const deleteBtn = e.target.closest('[data-delete-id]');

        if (deleteBtn) {

            askDelete(
                Number(deleteBtn.dataset.deleteId),
                deleteBtn.dataset.name,
                deleteBtn
            );

        }

    });

    // Report buttons

    $('priceReportBtn').addEventListener(
        'click', priceReport
    );

    $('categoryReportBtn').addEventListener(
        'click', categoryReport
    );

    $('topStockBtn').addEventListener(
        'click', topStockReport
    );

    $('refreshBtn').addEventListener(
        'click', clearFilters
    );

    // Sidebar navigation

    for (const id of ['navReports', 'viewReports']) {

        $(id)?.addEventListener('click', openReports);

    }

    for (const id of [
        'navLow',
        'reviewStock',
        'seeLow',
        'lowReportBtn'
    ]) {

        $(id)?.addEventListener('click', showLow);

    }

    $('navAdd')?.addEventListener('click', () => {

        $('addBtn').click();

    });

    $('navDashboard')?.addEventListener('click', async () => {

        await showDashboard();

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

    });

    $('closeReports')?.addEventListener(
        'click', showDashboard
    );

    $('seeTop')?.addEventListener('click', () => {

        runReport(
            API + '/reports/top-stock?limit=20',
            'Top Stocked Products'
        );

    });

}

// ==========================================
// PRODUCT NAME VALIDATION
// ==========================================

function validProductName(value) {

    return /^[A-Za-z ]{1,100}$/.test(value)
        && value.trim() !== '';

}

// ==========================================
// QUANTITY VALIDATION
// ==========================================

function validQuantity() {

    const value = quantityInput.value;

    return value !== ''
        && /^\d+$/.test(value)
        && Number.isInteger(Number(value))
        && Number(value) >= 0
        && Number(value) <= 100;

}

// ==========================================
// PRICE VALIDATION
// ==========================================

function validPrice() {

    const value = priceInput.value;
    const price = Number(value);

    return value !== ''
        && Number.isFinite(price)
        && price >= 0.01
        && price <= 99999999.99
        && /^\d+(?:\.\d{1,2})?$/.test(value);

}

// ==========================================
// RESTRICT INVALID CHARACTERS
// ==========================================

function restrictCharacters(input, allowed, message, hintId) {

    const hint = $(hintId);

    function warn() {

        if (hint) {

            hint.textContent = message;
            hint.classList.add('text-danger');

        }

    }

    // Block invalid keyboard characters

    input.addEventListener('keydown', e => {

        if (e.ctrlKey || e.metaKey || e.altKey) return;

        if (
            e.key.length === 1 &&
            !allowed.test(e.key)
        ) {

            e.preventDefault();
            warn();

        }

    });

    // Block invalid characters before insertion

    input.addEventListener('beforeinput', e => {

        if (e.data && !allowed.test(e.data)) {

            e.preventDefault();
            warn();

        }

    });

    // Block invalid pasted text

    input.addEventListener('paste', e => {

        const text =
            e.clipboardData?.getData('text') ?? '';

        if (!allowed.test(text)) {

            e.preventDefault();
            warn();

        }

    });

}

// ==========================================
// REAL-TIME INPUT VALIDATION
// ==========================================

function setupValidation() {

    // PRODUCT NAME: ONLY LETTERS AND SPACES

    restrictCharacters(
        productNameInput,
        /^[A-Za-z ]+$/,
        'Numbers and special characters are not allowed.',
        'nameRule'
    );

    productNameInput.addEventListener('input', () => {

        productNameInput.value = productNameInput.value
            .replace(/[^A-Za-z ]/g, '')
            .slice(0, 100);

        productNameInput.setCustomValidity(
            validProductName(productNameInput.value)
                ? ''
                : 'Enter a valid product name.'
        );

        const hint = $('nameRule');

        if (hint) {

            hint.textContent =
                'Only letters and spaces allowed. No numbers or special characters.';

            hint.classList.remove('text-danger');

        }

    });

    // QUANTITY: ONLY 0 TO 100

    restrictCharacters(
        quantityInput,
        /^\d+$/,
        'Only whole numbers from 0 to 100 are allowed.',
        'quantityRule'
    );

    quantityInput.addEventListener('keydown', e => {

        if (['-', '+', '.', 'e', 'E'].includes(e.key)) {

            e.preventDefault();

        }

    });

    quantityInput.addEventListener('input', () => {

        const value = quantityInput.value;

        if (value !== '') {

            if (!/^\d+$/.test(value)) {

                quantityInput.value = '';

            } else if (Number(value) > 100) {

                quantityInput.value = '100';

            }

        }

        quantityInput.setCustomValidity(
            validQuantity()
                ? ''
                : 'Enter a whole number from 0 to 100.'
        );

        const hint = $('quantityRule');

        if (hint) {

            hint.textContent =
                'Minimum quantity: 0. Maximum quantity: 100.';

            hint.classList.remove('text-danger');

        }

    });

    // PRICE: POSITIVE DECIMAL VALUES

    priceInput.addEventListener('keydown', e => {

        if (['-', '+', 'e', 'E'].includes(e.key)) {

            e.preventDefault();

        }

    });

    priceInput.addEventListener('paste', e => {

        const text =
            e.clipboardData?.getData('text') ?? '';

        if (!/^\d+(?:\.\d{1,2})?$/.test(text)) {

            e.preventDefault();

        }

    });

    priceInput.addEventListener('input', () => {

        priceInput.setCustomValidity(
            validPrice()
                ? ''
                : 'Enter a positive price with at most two decimal places.'
        );

    });

}

// ==========================================
// ADD AND UPDATE PRODUCT
// ==========================================

async function saveProduct(event) {

    event.preventDefault();

    const payload = {

        productName: productNameInput.value.trim(),
        category: categoryInput.value.trim(),
        price: Number(priceInput.value),
        quantity: Number(quantityInput.value)

    };

    if (!validProductName(payload.productName)) {

        showAlert(
            'Product Name must contain only letters and spaces.',
            'danger'
        );

        return;

    }

    if (!payload.category) {

        showAlert(
            'Please select a category.',
            'danger'
        );

        return;

    }

    if (!validPrice()) {

        showAlert(
            'Price must be greater than zero with at most two decimal places.',
            'danger'
        );

        return;

    }

    if (!validQuantity()) {

        showAlert(
            'Quantity must be between 0 and 100.',
            'danger'
        );

        return;

    }

    const id = productIdInput.value;

    const method = id ? 'PUT' : 'POST';

    const url = id ? `${API}/${id}` : API;

    saveBtn.disabled = true;

    try {

        const saved = await request(url, {

            method: method,

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(payload)

        });

        productModal.hide();

        resetForm();

        showAlert(

            id
                ? 'Product updated successfully.'
                : `Product #${saved.productId} added successfully.`,

            'success'

        );

        try {

            await refreshView();

        } catch (error) {

            showAlert(
                'Product saved, but refresh failed: ' + error.message,
                'warning'
            );

        }

    } catch (error) {

        showAlert(error.message, 'danger');

    } finally {

        saveBtn.disabled = false;

    }

}

// ==========================================
// LOAD ALL PRODUCTS
// ==========================================

async function loadProducts() {

    try {

        const products = await request(API);

        activeReport = null;

        $('searchProducts').value = '';

        reportTitle.textContent = 'All Products';

        currentProducts = products;
        catalog = products;

        displayProducts();

    } catch (error) {

        showAlert(
            'Could not load products: ' + error.message,
            'danger'
        );

    }

}

// ==========================================
// DISPLAY PRODUCTS
// ==========================================

function displayProducts() {

    const search = norm($('searchProducts').value);

    const products = currentProducts.filter(p =>

        norm([
            p.productId,
            p.productName,
            p.category
        ].join(' ')).includes(search)

    );

    const sort = $('sortQuantity').value;

    if (sort === 'asc') {

        products.sort(
            (a, b) => a.quantity - b.quantity
        );

    } else if (sort === 'desc') {

        products.sort(
            (a, b) => b.quantity - a.quantity
        );

    }

    totalProducts.textContent = products.length;

    renderProducts(products);
    renderOverview();

}

// ==========================================
// PRODUCT TABLE
// ==========================================

function renderProducts(products) {

    if (!products.length) {

        productTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    No matching products found.
                </td>
            </tr>
        `;

        return;

    }

    productTableBody.innerHTML = products.map(p => {

        const qty = Number(p.quantity);
        const id = Number(p.productId);

        const status = qty === 0
            ? 'Out of Stock'
            : qty < 10
                ? 'Low Stock'
                : 'In Stock';

        const badgeClass = qty === 0
            ? 'text-bg-danger'
            : qty < 10
                ? 'text-bg-warning'
                : 'text-bg-success';

        return `
            <tr>

                <td>#${id}</td>

                <td>
                    <strong>
                        ${escapeHtml(p.productName)}
                    </strong>
                </td>

                <td>
                    ${escapeHtml(p.category)}
                </td>

                <td>${money(p.price)}</td>

                <td>${qty}</td>

                <td>
                    <span class="badge ${badgeClass}">
                        ${status}
                    </span>
                </td>

                <td>

                    <div class="product-actions">

                        <button
                            type="button"
                            class="subtle-btn"
                            data-edit-id="${id}">
                            Edit
                        </button>

                        <button
                            type="button"
                            class="subtle-btn delete-btn"
                            data-delete-id="${id}"
                            data-name="${escapeHtml(p.productName)}">
                            Delete
                        </button>

                    </div>

                </td>

            </tr>
        `;

    }).join('');

}

// ==========================================
// EDIT PRODUCT
// ==========================================

async function editProduct(id) {

    try {

        const product = await request(`${API}/${id}`);

        resetForm();

        productIdInput.value = product.productId;
        productNameInput.value = product.productName;
        categoryInput.value = product.category;
        priceInput.value = product.price;
        quantityInput.value = product.quantity;

        formTitle.textContent = `Edit Product #${id}`;

        saveBtn.textContent = 'Update Product';

        productNameInput.setCustomValidity('');
        priceInput.setCustomValidity('');
        quantityInput.setCustomValidity('');

        $('formAlert').innerHTML = '';

        productModal.show();

    } catch (error) {

        showAlert(
            'Unable to edit product: ' + error.message,
            'danger'
        );

    }

}

// ==========================================
// DELETE PRODUCT - CORRECTED
// ==========================================

async function askDelete(id, name, button) {

    if (!Number.isInteger(id) || id <= 0) {

        showAlert('Invalid Product ID.', 'danger');
        return;

    }

    if (deletingProducts.has(id)) return;

    // Normal browser confirmation.
    // No Bootstrap delete modal is required.

    const confirmed = window.confirm(

        'Are you sure you want to delete "' + name + '"?'

    );

    if (!confirmed) return;

    deletingProducts.add(id);

    if (button) button.disabled = true;

    try {

        // Send DELETE request to Spring Boot

        await request(

            `${API}/${id}`,

            {
                method: 'DELETE'
            },

            false

        );

        // Remove the deleted product from the current view

        catalog = catalog.filter(
            p => Number(p.productId) !== id
        );

        currentProducts = currentProducts.filter(
            p => Number(p.productId) !== id
        );

        displayProducts();

        showAlert(
            'Product deleted successfully.',
            'success'
        );

        // Refresh dashboard and active reports

        try {

            await refreshView();

        } catch (error) {

            showAlert(
                'Product deleted, but refresh failed: ' + error.message,
                'warning'
            );

        }

    } catch (error) {

        console.error('Delete error:', error);

        showAlert(
            'Unable to delete product: ' + error.message,
            'danger'
        );

    } finally {

        deletingProducts.delete(id);

        if (button) button.disabled = false;

    }

}

// ==========================================
// RESET PRODUCT FORM
// ==========================================

function resetForm() {

    form.reset();

    productIdInput.value = '';
    productNameInput.value = '';
    categoryInput.value = '';
    priceInput.value = '';
    quantityInput.value = '0';

    productNameInput.setCustomValidity('');
    priceInput.setCustomValidity('');
    quantityInput.setCustomValidity('');

    formTitle.textContent = 'Add Product';

    saveBtn.textContent = 'Save Product';

    const nameRule = $('nameRule');

    if (nameRule) {

        nameRule.textContent =
            'Only letters and spaces allowed. No numbers or special characters.';

        nameRule.classList.remove(
            'invalid-name',
            'text-danger'
        );

    }

    const quantityRule = $('quantityRule');

    if (quantityRule) {

        quantityRule.textContent =
            'Minimum quantity: 0. Maximum quantity: 100.';

        quantityRule.classList.remove('text-danger');

    }

    $('formAlert').innerHTML = '';

}

// ==========================================
// PRICE REPORT
// ==========================================

async function priceReport() {

    const value = $('minPrice').value;

    if (
        value === '' ||
        !Number.isFinite(Number(value)) ||
        Number(value) < 0
    ) {

        currentProducts = [];

        displayProducts();

        showAlert(
            'Enter a minimum price of 0 or greater.',
            'warning'
        );

        return;

    }

    await runReport(

        `${API}/reports/price?minPrice=${encodeURIComponent(value)}`,

        `Products with price ≥ ₹${Number(value).toFixed(2)}`

    );

}

// ==========================================
// CATEGORY REPORT
// ==========================================

async function categoryReport() {

    const category = $('categoryFilter').value.trim();

    if (!category) {

        showAlert(
            'Please select a category.',
            'warning'
        );

        return;

    }

    await runReport(

        `${API}/reports/category?category=${encodeURIComponent(category)}`,

        `Category: ${category}`

    );

}

// ==========================================
// TOP STOCK REPORT
// ==========================================

async function topStockReport() {

    const limit = Number($('topLimit').value);

    if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {

        showAlert(
            'Top-stock limit must be between 1 and 100.',
            'warning'
        );

        return;

    }

    await runReport(

        `${API}/reports/top-stock?limit=${limit}`,

        `Top ${limit} Products by Quantity`

    );

}

// ==========================================
// EXECUTE REPORTS
// ==========================================

async function runReport(url, title) {

    try {

        const products = await request(url);

        activeReport = {
            url: url,
            title: title
        };

        currentProducts = products;

        reportTitle.textContent = title;

        $('searchProducts').value = '';

        $('sortQuantity').value = 'none';

        displayProducts();

        $('inventory').scrollIntoView({

            behavior: 'smooth'

        });

    } catch (error) {

        showAlert(
            'Unable to load report: ' + error.message,
            'danger'
        );

    }

}

// ==========================================
// REFRESH CURRENT VIEW
// ==========================================

async function refreshView() {

    const report = activeReport;

    catalog = await request(API);

    if (report && report.low) {

        currentProducts = await request(

            API + '/reports/low-stock'

        );

    } else if (report && report.url !== API) {

        currentProducts = await request(report.url);

    } else {

        currentProducts = catalog;

    }

    reportTitle.textContent = report

        ? report.low
            ? 'Low-stock products'
            : report.title

        : 'All Products';

    displayProducts();

}

// ==========================================
// DASHBOARD OVERVIEW
// ==========================================

function renderOverview() {

    const low = catalog.filter(
        p => Number(p.quantity) < 10
    );

    const stocked = catalog.filter(
        p => Number(p.quantity) > 0
    ).length;

    const healthy = catalog.length - low.length;

    // Total Stock Quantity

    const totalStock = catalog.reduce(

        (sum, p) => sum + Number(p.quantity),

        0

    );

    // Total Inventory Value
    // Price multiplied by Quantity

    const inventoryValue = catalog.reduce(

        (sum, p) =>
            sum + Number(p.price) * Number(p.quantity),

        0

    );

    const set = (id, value) => {

        const element = $(id);

        if (element) {

            element.textContent = value;

        }

    };

    set(

        'heroTitle',

        `You have ${stocked} product${stocked === 1 ? '' : 's'} in stock`

    );

    set(

        'stockPill',

        `${stocked} products in stock`

    );

    set('metricTotal', catalog.length);

    set('metricLow', low.length);

    set('metricStock', totalStock);

    set('metricValue', money(inventoryValue));

    set(

        'alertCount',

        `${low.length} products are currently below the 10-unit minimum threshold.`

    );

    // Inventory health calculation

    const percentage = catalog.length

        ? Math.round(healthy / catalog.length * 100)

        : 0;

    set(

        'healthText',

        `${percentage}% adequately stocked`

    );

    if ($('healthBar')) {

        $('healthBar').style.width = percentage + '%';

    }

    // Low stock and top stock cards

    const mini = (p, isLow) => `

        <article class="insight-card">

            <strong>
                ${escapeHtml(p.productName)}
            </strong>

            <small>

                Stock: ${Number(p.quantity)}

                units ${isLow ? 'left' : 'available'}

            </small>

            <span class="mini-badge ${isLow ? 'low' : ''}">

                ${Number(p.quantity) === 0
                    ? 'Out of Stock'
                    : isLow
                        ? 'Low Stock'
                        : 'Top Stock'}

            </span>

        </article>

    `;

    $('lowList').innerHTML =

        low.sort(
            (a, b) => a.quantity - b.quantity
        )

        .slice(0, 3)

        .map(p => mini(p, true))

        .join('')

        || '<p class="empty-state">No low-stock products.</p>';

    $('topList').innerHTML =

        [...catalog]

        .sort(
            (a, b) => b.quantity - a.quantity
        )

        .slice(0, 4)

        .map(p => mini(p, false))

        .join('')

        || '<p class="empty-state">No inventory yet.</p>';

}

// ==========================================
// LOW STOCK REPORT
// ==========================================

async function showLow() {

    try {

        catalog = await request(API);

        currentProducts = await request(

            API + '/reports/low-stock'

        );

        activeReport = {
            low: true
        };

        reportTitle.textContent = 'Low-stock products';

        $('searchProducts').value = '';

        $('reportsPanel').hidden = true;

        setActiveNav('navLow');

        displayProducts();

        $('inventory').scrollIntoView({

            behavior: 'smooth'

        });

    } catch (error) {

        showAlert(error.message, 'danger');

    }

}

// ==========================================
// OPEN REPORTS
// ==========================================

async function openReports() {

    const panel = $('reportsPanel');

    panel.hidden = false;

    setActiveNav('navReports');

    try {

        catalog = await request(API);

        currentProducts = catalog;

        activeReport = {

            url: API,
            title: 'All Products Report'

        };

        reportTitle.textContent = activeReport.title;

        $('searchProducts').value = '';

        displayProducts();

        panel.scrollIntoView({

            behavior: 'smooth',
            block: 'start'

        });

    } catch (error) {

        showAlert(
            'Unable to load reports: ' + error.message,
            'danger'
        );

    }

}

// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

function setActiveNav(id) {

    document.querySelectorAll('.nav-item')
        .forEach(button => {

            button.classList.remove('active');

        });

    $(id)?.classList.add('active');

}

async function showDashboard() {

    $('reportsPanel').hidden = true;

    setActiveNav('navDashboard');

    await loadProducts();

}

// ==========================================
// CLEAR FILTERS
// ==========================================

function clearFilters() {

    $('minPrice').value = '';

    $('categoryFilter').value = '';

    $('topLimit').value = 5;

    $('sortQuantity').value = 'none';

    $('searchProducts').value = '';

    loadProducts();

}

// ==========================================
// REST API REQUEST
// ==========================================

async function request(
    url,
    options = {},
    expectJson = true
) {

    const response = await fetch(url, {

        cache: 'no-store',

        ...options

    });

    if (!response.ok) {

        let message =

            `Request failed (${response.status})`;

        try {

            const error = await response.json();

            if (error.validationErrors) {

                message = Object.values(
                    error.validationErrors
                ).join(' | ');

            } else if (error.message) {

                message = error.message;

            }

        } catch (_) {

            // Keep default error message.

        }

        throw new Error(message);

    }

    // DELETE requests return HTTP 204 No Content

    if (!expectJson || response.status === 204) {

        return null;

    }

    return response.json();

}

// ==========================================
// ALERT MESSAGES
// ==========================================

function showAlert(message, type) {

    const modalElement = $('productModal');

    const target =

        modalElement.classList.contains('show')
        && type !== 'success'

            ? $('formAlert')

            : alertBox;

    target.innerHTML = `

        <div class="alert alert-${type}
                    alert-dismissible fade show"
             role="alert">

            ${escapeHtml(message)}

            <button

                type="button"

                class="btn-close"

                data-bs-dismiss="alert"

                aria-label="Close">

            </button>

        </div>

    `;

}

// ==========================================
// FORMAT PRICE
// ==========================================

function money(value) {

    return Number(value).toLocaleString(

        'en-IN',

        {

            style: 'currency',

            currency: 'INR'

        }

    );

}

// ==========================================
// NORMALIZE SEARCH TEXT
// ==========================================

function norm(value) {

    return String(value ?? '')

        .toLowerCase()

        .trim();

}

// ==========================================
// SAFE HTML
// ==========================================

function escapeHtml(value) {

    return String(value ?? '')

        .replaceAll('&', '&amp;')

        .replaceAll('<', '&lt;')

        .replaceAll('>', '&gt;')

        .replaceAll('"', '&quot;')

        .replaceAll("'", '&#039;');

}

// ==========================================
// START APPLICATION
// ==========================================

if (document.readyState === 'loading') {

    document.addEventListener(
        'DOMContentLoaded',
        initialize
    );

} else {

    initialize();

}