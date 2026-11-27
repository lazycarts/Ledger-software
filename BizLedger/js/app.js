// js/app.js (Final Version - All Features Active, Improved)

// ===================================
// === 1. GLOBAL HELPERS & SETTINGS
// ===================================

// --- Helper for formatting currency ---
function formatCurrency(amount) {
    const numAmount = Number(amount) || 0;
    // Use user configured currency, defaulting to 'PKR'
    const currencySymbol = (currentUserSettings && currentUserSettings.currency) ? currentUserSettings.currency : 'PKR';
    const space = currencySymbol.length > 1 ? ' ' : ''; // Add space for codes like PKR
    return `${currencySymbol}${space}${numAmount.toFixed(2)}`;
}

function parseDocDate(d) {
    if (!d) return new Date();
    if (typeof d.toDate === 'function') return d.toDate();
    if (d && typeof d === 'object' && d.seconds !== undefined) return new Date(d.seconds * 1000);
    if (d instanceof Date) return d;
    if (typeof d === 'string' || typeof d === 'number') {
        const parsed = new Date(d);
        if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
}

function getLocalDateStr(d) {
    if (!d) return getTodayDateStr();
    let dateObj;
    if (typeof parseDocDate === 'function') {
        dateObj = parseDocDate(d);
    } else if (d && typeof d.toDate === 'function') {
        dateObj = d.toDate();
    } else if (d && typeof d === 'object' && d.seconds !== undefined) {
        dateObj = new Date(d.seconds * 1000);
    } else if (d instanceof Date) {
        dateObj = d;
    } else {
        dateObj = new Date(d);
    }
    if (isNaN(dateObj.getTime())) return getTodayDateStr();

    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

// User settings (initialized with defaults, updated on load)
let currentUserSettings = { currency: 'PKR', plan: 'basic' };

let profitLossChart = null;

// --- Flags to track initial data load --- (Add these)
let initialProductsLoaded = false;
let initialSalesLoaded = false;
let initialExpensesLoaded = false;
// --- End Flags ---


// === Global App Variables ===
let currentUserId = null;
let currentUser = null; // Firebase user object
let allProducts = [];
let salesCart = [];
let allSales = [];
let allExpenses = [];
let allContacts = [];
let currentInvoiceItems = [];
let currentViewingInvoice = null;
let allPurchaseOrders = [];
let currentCreatingPO = { items: [] }; // Holds items being added to a new PO
let currentViewingPO = null; // Holds the data of the PO being viewed/received
let allStaff = [];
let allDailySoftwareFees = []; // Holds 1% software usage fee records
let allKhataEntries = []; // Holds Khata / Credit Ledger records
let dashboardSalesChart = null; // Chart.js instance for Sales on Dashboard
let dashboardExpensesChart = null; // Chart.js instance for Expenses on Dashboard

// Debounce helper for search inputs
function debounce(func, wait) { let timeout; return function executedFunction(...args) { const later = () => { clearTimeout(timeout); func(...args); }; clearTimeout(timeout); timeout = setTimeout(later, wait); }; }


// ===================================
// === 2. DOM ELEMENT SELECTORS (Check against Final HTML)
// ===================================
// General UI
const sidebar = document.getElementById('sidebar');
const navItems = document.querySelectorAll('.nav-item');
const pages = document.querySelectorAll('.page');
const mobilePageTitle = document.getElementById('mobile-page-title');
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const menuCloseBtn = document.getElementById('menu-close-btn');

// Dashboard
const dashboardMainGrid = document.getElementById('dashboard-main-grid');
const dashStatTotalProducts = document.getElementById('dash-stat-total-products');
const dashStatStockValue = document.getElementById('dash-stat-stock-value');
const dashStatLowStockCount = document.getElementById('dash-stat-low-stock-count');
const dashStatTotalSales = document.getElementById('dash-stat-total-sales');
const dashSalesPeriod = document.getElementById('dash-sales-period');
const lowStockBody = document.getElementById('low-stock-body');
const dashboardSalesChartCanvas = document.getElementById('dashboard-sales-chart');
const dashSalesChartPeriod = document.getElementById('dash-sales-chart-period');
const dashboardExpensesChartCanvas = document.getElementById('dashboard-expenses-chart');
const dashExpensesChartPeriod = document.getElementById('dash-expenses-chart-period');
const activityFeedContent = document.getElementById('activity-feed-content');
const dashboardDateRangeSelect = document.getElementById('dashboard-date-range');

// Inventory
const addProductForm = document.getElementById('add-product-form');
const productsTableBody = document.getElementById('products-table-body');


// === Product Edit Modal Elements === (Add this block)
const productEditModal = document.getElementById('product-edit-modal');
const editProductForm = document.getElementById('edit-product-form');
const editProductId = document.getElementById('edit-product-id');
const editProductName = document.getElementById('edit-product-name');
const editProductCategory = document.getElementById('edit-product-category');
const editProductUnit = document.getElementById('edit-product-unit');
const editProductStock = document.getElementById('edit-product-stock');
const editProductReorderPoint = document.getElementById('edit-product-reorder-point');
const editProductBuyPrice = document.getElementById('edit-product-buy-price');
const editProductSellPrice = document.getElementById('edit-product-sell-price');
const editProductSupplier = document.getElementById('edit-product-supplier');
const productEditModalCloseBtn = productEditModal?.querySelector('.modal-close-btn'); // Optional chaining

// Sales
const salesProductGrid = document.getElementById('sales-product-grid');
const salesSearchBar = document.getElementById('sales-search-bar');
const cartItemsList = document.getElementById('cart-items-list');
const cartSubtotalEl = document.getElementById('cart-subtotal');
const cartTaxEl = document.getElementById('cart-tax');
const cartTotalEl = document.getElementById('cart-total');
const salesCustomerNameInput = document.getElementById('sales-customer-name');
const salesCustomerPhoneInput = document.getElementById('sales-customer-phone');
const completeSaleBtn = document.getElementById('complete-sale-btn');
const printReceiptBtn = document.getElementById('print-receipt-btn');

// PO
const showCreatePoBtn = document.getElementById('show-create-po-btn');
const poTableBody = document.getElementById('po-table-body');
const poCreateModal = document.getElementById('po-create-modal');
const createPoForm = document.getElementById('create-po-form');
const poSupplierSelect = document.getElementById('po-supplier-select');
const poDateInput = document.getElementById('po-date');
const poProductSearch = document.getElementById('po-product-search');
const poProductGrid = document.getElementById('po-product-grid');
const poItemsList = document.getElementById('po-items-list');
const poViewModal = document.getElementById('po-view-modal');
const modalPoId = document.getElementById('modal-po-id');
const modalPoDate = document.getElementById('modal-po-date');
const modalPoSupplier = document.getElementById('modal-po-supplier');
const modalPoStatus = document.getElementById('modal-po-status');
const modalPoItemsBody = document.getElementById('modal-po-items-body');
const receivePoItemsBtn = document.getElementById('receive-po-items-btn');
const poCreateModalCloseBtn = poCreateModal?.querySelector('.modal-close-btn');
const poViewModalCloseBtn = poViewModal?.querySelector('.modal-close-btn');

// Expenses
const addExpenseForm = document.getElementById('add-expense-form');
const expensesTableBody = document.getElementById('expenses-table-body');

// Reports
const reportStartDate = document.getElementById('report-start-date');
const reportEndDate = document.getElementById('report-end-date');
const reportFilterBtn = document.getElementById('report-filter-btn');
const reportLedgerBody = document.getElementById('report-ledger-body');
const statTotalRevenue = document.getElementById('stat-total-revenue');
const statCOGS = document.getElementById('stat-cogs');
const statGrossProfit = document.getElementById('stat-gross-profit');
const statTotalExpenses = document.getElementById('stat-total-expenses');
const statNetProfit = document.getElementById('stat-net-profit');
const statNetProfitCard = document.getElementById('stat-card-net-profit');

// Contacts (Use unique ID from HTML if needed, e.g., add-contact-form-page)
const addContactForm_Contacts = document.getElementById('add-contact-form');
const contactsTableBody_Contacts = document.getElementById('contacts-table-body');

// Invoicing
const invoiceCustomerSelect = document.getElementById('invoice-customer-select');
const invoiceProductSearch = document.getElementById('invoice-product-search');
const invoiceProductGrid = document.getElementById('invoice-product-grid');
const invoiceItemsList = document.getElementById('invoice-items-list');
const invoiceSubtotalEl = document.getElementById('invoice-subtotal');
const invoiceTotalEl = document.getElementById('invoice-total');
const saveInvoiceBtn = document.getElementById('save-invoice-btn');
const printInvoiceBtn = document.getElementById('print-invoice-btn');

// Invoice History
const invoiceHistoryBody = document.getElementById('invoice-history-body');

// Invoice View Modal
const invoiceViewModal = document.getElementById('invoice-view-modal');
const modalCloseBtn_Invoice = invoiceViewModal?.querySelector('.modal-close-btn');
const modalInvoiceContent = document.getElementById('modal-invoice-content');
const modalInvoiceId = document.getElementById('modal-invoice-id');
const modalInvoiceDate = document.getElementById('modal-invoice-date');
const modalInvoiceCustomer = document.getElementById('modal-invoice-customer');
const modalInvoiceItems = document.getElementById('modal-invoice-items');
const modalInvoiceSubtotal = document.getElementById('modal-invoice-subtotal');
const modalInvoiceTotal = document.getElementById('modal-invoice-total');
const modalPrintInvoiceBtn = document.getElementById('modal-print-invoice-btn');

// Settings
const businessProfileForm = document.getElementById('business-profile-form');
const settingBusinessName = document.getElementById('setting-business-name');
const settingBusinessAddress = document.getElementById('setting-business-address');
const settingBusinessPhone = document.getElementById('setting-business-phone');
const currencySettingForm = document.getElementById('currency-setting-form');
const settingCurrency = document.getElementById('setting-currency');
const exportProductsBtn = document.getElementById('export-products-btn');
const exportSalesBtn = document.getElementById('export-sales-btn');
const exportExpensesBtn = document.getElementById('export-expenses-btn');

// Staff
const addStaffForm_Staff = document.getElementById('add-staff-form'); // Use unique ID from HTML if needed
const staffTableBody = document.getElementById('staff-table-body');


// ===================================
// === 3. INITIALIZATION & NAVIGATION
// ===================================

// --- Main Initialization (Called from auth.js) ---
function initializeAppLogic(user) {
    currentUser = user; currentUserId = user.uid;
    console.log("Initializing App Logic for User:", user.email);
    currentUser = user;
    currentUserId = user.uid; // Note: For staff, this is the owner's UID so they view owner's data

    // --- Reset Flags on Login ---
    initialProductsLoaded = false;
    initialSalesLoaded = false;
    initialExpensesLoaded = false;
    // --- End Reset ---

    // Check if user is staff and enforce sidebar permissions
    const staffSessionData = localStorage.getItem('activeStaffSession');
    if (staffSessionData) {
        try {
            const staffSession = JSON.parse(staffSessionData);
            if (staffSession.isStaff && staffSession.allowedPages) {
                console.log("Applying staff permissions:", staffSession.allowedPages);
                navItems.forEach(item => {
                    const pageId = item.getAttribute('data-page');
                    if (staffSession.allowedPages.includes(pageId)) {
                        item.style.display = 'block';
                    } else {
                        item.style.display = 'none'; // Hide unauthorized pages from staff
                    }
                });

                // Auto select first allowed page
                const firstAllowed = navItems[0] ? Array.from(navItems).find(i => i.style.display !== 'none') : null;
                if (firstAllowed) firstAllowed.click();
            }
        } catch (e) { console.error("Error parsing staff session:", e); }
    } else {
        // Main user / Owner has full access to all pages
        navItems.forEach(item => item.style.display = 'block');
    }

    attachEventListeners(); // Attach listeners that need the user context
    loadUserSettings(); // Load settings first (calls other loads inside)
}

// --- Load User Settings (Triggers other loads) ---
function loadUserSettings() {
    if (!currentUserId || !db) return console.error("User/DB missing");
    db.collection('users').doc(currentUserId).onSnapshot((doc) => {
        let firstLoad = !currentUserSettings.planLoaded; // Check flag
        if (doc.exists) {
            currentUserSettings = { currency: 'PKR', plan: 'basic', ...doc.data(), planLoaded: true }; // Set flag
            console.log("Settings loaded/updated:", currentUserSettings);
            // Populate settings form
            if (settingBusinessName) settingBusinessName.value = currentUserSettings.businessName || '';
            if (settingBusinessAddress) settingBusinessAddress.value = currentUserSettings.businessAddress || '';
            if (settingBusinessPhone) settingBusinessPhone.value = currentUserSettings.businessPhone || '';
            if (settingCurrency) settingCurrency.value = currentUserSettings.currency || 'PKR';

            // Load data only on first load
            if (firstLoad) {
                console.log("First settings load, triggering data loads...");
                loadProducts(); loadExpenses(); loadReportsData(); loadContacts();
                loadInvoiceHistory(); loadStaff(); loadPurchaseOrders(); loadReturns(); loadOrderTakerLedger(); loadDailySoftwareFees(); loadKhataEntries();
            } else { // On updates (e.g., currency change), re-render affected UI
                console.log("Settings updated, re-rendering UI...");
                generateReport(); // Includes chart updates
                updateDashboard(); // Includes chart updates
                renderSalesProducts(); renderCart();
                renderInvoiceProducts(); renderInvoicePreview();
            }
        } else {
            console.warn("User settings doc not found! Attempting recreation.");
            currentUserSettings = { currency: 'PKR', plan: 'basic', planLoaded: true }; // Use defaults and set flag
            if (typeof createInitialUserData === 'function' && currentUser) { createInitialUserData(currentUser); } // Create doc
            if (firstLoad) { loadProducts(); loadExpenses(); loadReportsData(); loadContacts(); loadInvoiceHistory(); loadStaff(); loadPurchaseOrders(); loadReturns(); loadOrderTakerLedger(); }
        }
    }, (error) => { console.error("Error loading user settings:", error); currentUserSettings = { currency: 'PKR', plan: 'basic', planLoaded: true }; loadProducts(); loadExpenses(); loadReportsData(); loadContacts(); loadInvoiceHistory(); loadStaff(); loadPurchaseOrders(); loadReturns(); loadOrderTakerLedger(); });
}

// --- Page Switching ---
navItems.forEach(item => { item.addEventListener('click', () => { const pageId = item.getAttribute('data-page'); if (!document.getElementById(pageId)) return console.error(`Page ${pageId} not found!`); console.log("Switching to:", pageId); pages.forEach(p => { if (p) p.style.display = 'none'; }); const activePage = document.getElementById(pageId); if (activePage) activePage.style.display = 'block'; navItems.forEach(i => { i.classList.remove('active'); }); item.classList.add('active'); if (mobilePageTitle) mobilePageTitle.innerText = item.querySelector('a').textContent.trim(); if (window.innerWidth <= 1024 && sidebar) sidebar.classList.remove('sidebar-visible'); if (pageId === 'page-sales') renderSalesProducts(); if (pageId === 'page-invoicing') { renderInvoiceProducts(); renderTodayCategorySummaryLedger(); } if (pageId === 'page-dashboard') updateDashboard(); if (pageId === 'page-billings') renderBillingsPage(); if (pageId === 'page-khata') renderKhataPage(); if (pageId === 'page-purchase-orders') renderPOProductGrid(); if (pageId === 'page-returns') populateReturnProductSelect(); if (pageId === 'page-order-taker') loadOrderTakerPage(); if (pageId === 'page-supply-man') loadSupplyManPage(); }); });
// --- Mobile Menu Toggle ---
if (menuToggleBtn) menuToggleBtn.addEventListener('click', () => { if (sidebar) sidebar.classList.add('sidebar-visible'); });
if (menuCloseBtn) menuCloseBtn.addEventListener('click', () => { if (sidebar) sidebar.classList.remove('sidebar-visible'); });


// ===================================
// === 4. INVENTORY PAGE LOGIC
// ===================================
function attachInventoryListeners( ) { if (addProductForm) addProductForm.addEventListener('submit', handleAddProduct); if (productsTableBody) productsTableBody.addEventListener('click', handleInventoryTableClick); }
function handleAddProduct(e) { e.preventDefault(); console.log("Add product submitted"); const pN = document.getElementById('product-name')?.value; const c = document.getElementById('product-category')?.value; const unit = document.getElementById('product-unit')?.value || 'Pcs'; const s = parseFloat(document.getElementById('product-stock')?.value) || 0; const bP = parseFloat(document.getElementById('product-buy-price')?.value) || 0; const sP = parseFloat(document.getElementById('product-sell-price')?.value) || 0; const sup = document.getElementById('product-supplier')?.value; const rP = parseFloat(document.getElementById('product-reorder-point')?.value) || 0; if (!pN || isNaN(s) || isNaN(bP) || isNaN(sP)) return alert('Required fields missing.'); if (!currentUserId || !db) return; if (addProductForm) addProductForm.reset(); db.collection('users').doc(currentUserId).collection('products').add({ name: pN, category: c, unit: unit, stock: s, buyPrice: bP, sellPrice: sP, supplier: sup, reorderPoint: rP, createdAt: firebase.firestore.FieldValue.serverTimestamp() }).then(() => { if (typeof showToast === 'function') showToast('Product Added Successfully!', 'success'); else alert('Product Added!'); }).catch((err) => { console.error(err); alert('Error adding product.'); }); }
// js/app.js (REPLACE this function)

// js/app.js (REPLACE this function)

function loadProducts() {
    // Add checks for necessary elements and Firebase connection
    if (!currentUserId || !productsTableBody || !db) {
        console.error("loadProducts cannot run: User not logged in, table body missing, or DB not initialized.");
        if (productsTableBody) productsTableBody.innerHTML = '<tr><td colspan="7">Error loading product data.</td></tr>'; // Show error in table
        return;
    }

    console.log("Setting up product listener..."); // Debug line
    db.collection('users').doc(currentUserId).collection('products').orderBy('createdAt','desc')
      .onSnapshot((querySnapshot) => { // Arrow function for snapshot data

        console.log(`Product listener update: ${querySnapshot.size} products.`); // Debug line
        productsTableBody.innerHTML = ''; // Clear the table body first
        allProducts = []; // Clear the global product list

        if (querySnapshot.empty) {
            console.log("No products found in Firestore."); // Debug line
            productsTableBody.innerHTML = '<tr><td colspan="7">No products found. Add one using the form above.</td></tr>'; // Corrected colspan to 7

            // --- Set Flag & Check ---
            if (!initialProductsLoaded) initialProductsLoaded = true; // Set flag on first load (even if empty)
            // Call main updates IF all data is now loaded
            if (initialProductsLoaded && initialSalesLoaded && initialExpensesLoaded) {
                 console.log("Products loaded (empty). Rendering UI.");
                 updateDashboard();
                 generateReport();
            }
            // --- End Changes ---

            // Update other relevant parts if needed
            renderSalesProducts(); // Update grids immediately even if empty
            renderInvoiceProducts();
            return; // Stop processing if empty
        }

        // Loop through each product document in the snapshot
        querySnapshot.forEach((doc) => {
            const p=doc.data(); const pId=doc.id;
            allProducts.push({ id: pId, ...p }); // Add product to global list

            const r=document.createElement('tr');
            // Populate the row's HTML content
            r.innerHTML = `
                <td>${p.name||'N/A'}</td>
                <td>${p.category||'-'}</td>
                <td><strong>${p.stock||0}</strong> <small style="color:var(--primary-color); font-weight:bold;">${p.unit||'Pcs'}</small></td>
                <td>${p.reorderPoint !== undefined && p.reorderPoint !== '' ? p.reorderPoint + ' ' + (p.unit||'Pcs') : '-'}</td>  <td>${formatCurrency(p.buyPrice)}</td>   <td>${formatCurrency(p.sellPrice)}</td>  <td>
                    <button class="btn-edit" data-id="${pId}"><i class="fas fa-edit"></i></button>
                    <button class="btn-delete" data-id="${pId}"><i class="fas fa-trash"></i></button>
                </td>`;
            // Append the newly created row to the table body
            productsTableBody.appendChild(r);
        }); // End of loop through products

        console.log(`Processed ${allProducts.length} products.`); // Debug line

        // --- Set Flag & Check ---
        if (!initialProductsLoaded) initialProductsLoaded = true; // Set flag after processing
        // Call main updates IF all data is now loaded
        if (initialProductsLoaded && initialSalesLoaded && initialExpensesLoaded) {
             console.log("Products loaded. Rendering UI.");
             updateDashboard();
             generateReport();
        }
        // --- End Changes ---

        // After processing all products, update other UI sections that depend only on products
        renderSalesProducts();   // Update the Sales page product grid
        renderInvoiceProducts(); // Update the Invoice page product grid
        populateReturnProductSelect(); // Update Return page product dropdown
        renderCategoryDatalist(); // Update Category datalist dropdown
        renderTodayCategorySummaryLedger(); // Update Daily Category Ledger
        updateDashboard(); // Update Dashboard remaining stock & stats

    }, (error) => { // Add error handling for the listener itself
        console.error("Error fetching products snapshot:", error);
        productsTableBody.innerHTML = '<tr><td colspan="7">Error loading products. Check console for details.</td></tr>'; // Show error in table
         // Still try to trigger check even on error, maybe other data loaded
         if (!initialProductsLoaded) initialProductsLoaded = true; // Mark as 'attempted'
         // Call main updates IF all data is now loaded (even if this one failed but others succeeded)
         if (initialProductsLoaded && initialSalesLoaded && initialExpensesLoaded) {
            console.warn("Rendering UI after product load error.");
            updateDashboard();
            generateReport();
         }
    }); // End of onSnapshot listener
}
function handleInventoryTableClick(e) { const delBtn = e.target.closest('.btn-delete'); const editBtn = e.target.closest('.btn-edit'); if (delBtn) { const pId = delBtn.getAttribute('data-id'); if (pId && confirm('Delete product?')) db.collection('users').doc(currentUserId).collection('products').doc(pId).delete().then(() => showToast('Product deleted!', 'success')).catch((err) => { console.error(err); showToast('Error deleting product.', 'error'); }); } if (editBtn) {
        const productId = editBtn.getAttribute('data-id');
        console.log("Edit button clicked for:", productId);
        openEditProductModal(productId); // Call function to open modal
    } }


// ===================================
// === 5. SALES PAGE LOGIC
// ===================================
function attachSalesListeners() { 
    if (salesSearchBar) salesSearchBar.addEventListener('keyup', debounce(renderSalesProducts, 300)); 
    if (salesProductGrid) salesProductGrid.addEventListener('click', handleSalesGridClick); 
    if (cartItemsList) {
        cartItemsList.addEventListener('click', handleCartRemoveClick);
        cartItemsList.addEventListener('input', handleCartInputs);
        cartItemsList.addEventListener('change', handleCartInputs);
    }
    if (completeSaleBtn) completeSaleBtn.addEventListener('click', handleCompleteSale); 
    if (printReceiptBtn) printReceiptBtn.addEventListener('click', handlePrintReceipt); 
}

function handleCartInputs(e) {
    const target = e.target;
    const pId = target.getAttribute('data-id');
    if (!pId) return;
    const item = salesCart.find(i => i.id === pId);
    if (!item) return;

    const cartRow = target.closest('.cart-item');
    const qtyInput = cartRow?.querySelector('.cart-qty-input');
    const priceInput = cartRow?.querySelector('.cart-price-input');
    const amountInput = cartRow?.querySelector('.cart-amount-input');

    if (target.classList.contains('cart-qty-input')) {
        let val = parseFloat(target.value);
        if (isNaN(val) || val <= 0) return;

        if (val > item.stock) {
            showToast(`Only ${item.stock} available in stock.`, 'warning');
            val = item.stock;
            target.value = val;
        }

        item.quantity = val;
        const totalAmt = item.price * item.quantity;
        if (amountInput) amountInput.value = totalAmt.toFixed(2);
        updateCartTotals();
    } 
    else if (target.classList.contains('cart-price-input')) {
        let newPrice = parseFloat(target.value);
        if (isNaN(newPrice) || newPrice < 0) newPrice = 0;
        item.price = newPrice;
        const totalAmt = item.price * item.quantity;
        if (amountInput) amountInput.value = totalAmt.toFixed(2);
        updateCartTotals();
    }
    else if (target.classList.contains('cart-amount-input')) {
        let amt = parseFloat(target.value);
        if (isNaN(amt) || amt < 0) return;

        if (item.price > 0) {
            let newQty = amt / item.price;
            newQty = Math.round(newQty * 10000) / 10000;

            if (newQty > item.stock) {
                showToast(`Only ${item.stock} available in stock.`, 'warning');
                newQty = item.stock;
                amt = newQty * item.price;
                target.value = amt.toFixed(2);
            }

            item.quantity = newQty;
            if (qtyInput) qtyInput.value = newQty;
            updateCartTotals();
        }
    }
}
function renderSalesProducts() { /* ... Same logic ... */ if (!salesProductGrid || !salesSearchBar) return; salesProductGrid.innerHTML = ''; const sT = salesSearchBar.value.toLowerCase(); const fP = allProducts.filter(p => p.name.toLowerCase().includes(sT) || (p.category && p.category.toLowerCase().includes(sT))); if (fP.length === 0) { salesProductGrid.innerHTML = '<p class="muted-text">No products found.</p>'; return; } fP.forEach(p => { const c = document.createElement('div'); c.className = 'product-card'; c.setAttribute('data-id', p.id); if (p.stock <= 0) c.classList.add('disabled'); c.innerHTML = `<h4 class="product-card-name">${p.name}</h4><p class="product-card-stock">Stock: ${p.stock} ${p.unit||'Pcs'}</p><p class="product-card-price">${formatCurrency(p.sellPrice)}</p>`; salesProductGrid.appendChild(c); }); }
function handleSalesGridClick(e) { const c = e.target.closest('.product-card'); if (c && !c.classList.contains('disabled')) addToCart(c.getAttribute('data-id')); }
function addToCart(pId) { /* ... Same logic ... */ const p = allProducts.find(p => p.id === pId); if (!p || p.stock <= 0) return alert('Out of stock!'); const eI = salesCart.find(i => i.id === pId); if (eI) { if (eI.quantity >= p.stock) return alert('No more stock.'); eI.quantity++; } else { salesCart.push({ id: p.id, name: p.name, price: p.sellPrice, buyPrice: p.buyPrice, quantity: 1, unit: p.unit || 'Pcs', stock: p.stock }); } renderCart(); }
function renderCart() { 
    if (!cartItemsList) return; 
    cartItemsList.innerHTML = ''; 
    if (salesCart.length === 0) { 
        cartItemsList.innerHTML = '<p style="text-align:center;color:var(--text-color-muted);">Cart empty</p>'; 
        updateCartTotals(); 
        return; 
    } 
    salesCart.forEach(i => { 
        const el = document.createElement('div'); 
        el.className = 'cart-item'; 
        el.style.cssText = 'display:flex; flex-direction:column; gap:6px; padding:8px 0; border-bottom:1px dotted var(--border-color);';
        const isDecimalUnit = ['Kg', 'Ltr', 'Gm', 'Ml'].includes(i.unit);
        const stepVal = isDecimalUnit ? '0.01' : '1';
        const totalAmt = (i.price * i.quantity).toFixed(2);
        el.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong style="font-size:0.95rem;">${i.name}</strong>
                <div>
                    <span style="background:rgba(37,99,235,0.15); color:var(--primary-color); padding:2px 6px; border-radius:6px; font-weight:bold; font-size:0.75rem;">${i.unit || 'Pcs'}</span>
                    <button class="btn-cart-remove" data-id="${i.id}" aria-label="Remove ${i.name}" style="margin-left:6px;">&times;</button>
                </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; font-size:0.8rem; flex-wrap:wrap;">
                <div style="display:flex; align-items:center; gap:2px;">
                    <span style="color:var(--text-color-muted);">Rate:</span>
                    <input type="number" step="0.01" class="cart-price-input" data-id="${i.id}" value="${i.price}" style="width:65px; padding:3px 4px; text-align:center; border-radius:4px; border:1px solid var(--input-border); background:var(--input-bg); color:var(--text-color-primary); font-weight:bold;">
                </div>
                <div style="display:flex; align-items:center; gap:2px;">
                    <span style="color:var(--text-color-muted);">Qty:</span>
                    <input type="number" step="${stepVal}" class="cart-qty-input" data-id="${i.id}" value="${i.quantity}" min="0.01" max="${i.stock}" style="width:60px; padding:3px 4px; text-align:center; border-radius:4px; border:1px solid var(--input-border); background:var(--input-bg); color:var(--text-color-primary); font-weight:bold;">
                </div>
                <div style="display:flex; align-items:center; gap:2px;">
                    <span style="color:var(--text-color-muted);">Total:</span>
                    <input type="number" step="0.01" class="cart-amount-input" data-id="${i.id}" value="${totalAmt}" style="width:75px; padding:3px 4px; text-align:center; border-radius:4px; border:1px solid var(--input-border); background:var(--input-bg); color:var(--primary-color); font-weight:bold;">
                </div>
            </div>
        `; 
        cartItemsList.appendChild(el); 
    }); 
    updateCartTotals(); 
}
function updateCartTotals() { /* ... Same logic ... */ if (!cartSubtotalEl || !cartTaxEl || !cartTotalEl) return; const s = salesCart.reduce((t, i) => t + (i.price * i.quantity), 0); const tx = 0; const tot = s + tx; cartSubtotalEl.innerText = formatCurrency(s); cartTaxEl.innerText = formatCurrency(tx); cartTotalEl.innerText = formatCurrency(tot); }
function handleCartRemoveClick(e) { if (e.target.classList.contains('btn-cart-remove')) { const pId = e.target.getAttribute('data-id'); salesCart = salesCart.filter(i => i.id !== pId); renderCart(); } }
function handleCompleteSale() { if (salesCart.length === 0) return alert('Cart empty!'); if (!currentUserId || !db) return; let stockError = false; salesCart.forEach(i => { const pAll = allProducts.find(p => p.id === i.id); if (!pAll || pAll.stock < i.quantity) { stockError = true; alert(`Not enough stock for ${i.name}. Av: ${pAll ? pAll.stock : 0}`); } }); if (stockError) return; const completedItems = [...salesCart]; const sub = completedItems.reduce((t, i) => t + (i.price * i.quantity), 0); const total = sub; const custName = document.getElementById('sales-customer-name')?.value || 'Walk-in'; const custPh = document.getElementById('sales-customer-phone')?.value || ''; salesCart = []; renderCart(); updateCartTotals(); const custNameEl = document.getElementById('sales-customer-name'); const custPhoneEl = document.getElementById('sales-customer-phone'); if (custNameEl) custNameEl.value = ''; if (custPhoneEl) custPhoneEl.value = ''; const b = db.batch(); completedItems.forEach(i => { const pAll = allProducts.find(p => p.id === i.id); const pR = db.collection('users').doc(currentUserId).collection('products').doc(i.id); const nS = (pAll ? pAll.stock : i.stock) - i.quantity; b.update(pR, { stock: nS }); }); const sR = db.collection('users').doc(currentUserId).collection('sales').doc(); b.set(sR, { items: completedItems, subtotal: sub, tax: 0, total: total, customerName: custName, customerPhone: custPh, createdAt: firebase.firestore.FieldValue.serverTimestamp() }); b.commit().then(() => { if (typeof showToast === 'function') showToast('Sale Completed!', 'success'); else alert('Sale Completed!'); }).catch(err => { console.error(err); alert("Error completing sale."); }); }
function handlePrintReceipt() { /* ... Same logic ... */ if (salesCart.length === 0) return alert('Cart empty!'); const sub = salesCart.reduce((t, i) => t + (i.price * i.quantity), 0); const total = sub; const custName = salesCustomerNameInput?.value || 'Walk-in'; const custPh = salesCustomerPhoneInput?.value || ''; const rD = { items: salesCart, subtotal: sub, tax: 0, total: total, customerName: custName, customerPhone: custPh, date: new Date() }; printReceipt(rD); }
function printReceipt(rD) { /* ... Same logic + Business Info ... */ let pH = `<html><head><title>Receipt</title><style>body{font-family:'Courier New',monospace;margin:10px;font-size:10pt;}h3,h4{text-align:center;margin:5px 0;}p{margin:2px 0;}.biz-info{text-align:center;margin-bottom:10px;font-size:9pt;}.items{margin-top:10px;border-top:1px dashed #000;padding-top:5px;}.item-line{display:grid;grid-template-columns:1fr auto auto;gap:5px;margin:1px 0;}.item-line span:nth-child(2){text-align:right;}.item-line span:last-child{text-align:right;min-width:60px;}.totals{margin-top:10px;border-top:1px dashed #000;padding-top:5px;text-align:right;}strong{font-weight:bold;}.receipt-footer{text-align:center;margin-top:15px;padding-top:8px;border-top:1px dashed #000;font-size:8.5pt;}.receipt-footer p{margin:2px 0;}.wa-container{display:inline-flex;align-items:center;justify-content:center;gap:4px;margin-top:2px;}</style></head><body><div class="biz-info"><h4>${currentUserSettings.businessName || ''}</h4><p>${currentUserSettings.businessAddress || ''}</p><p>${currentUserSettings.businessPhone || ''}</p></div><h3>Sale Receipt</h3><p>Date: ${rD.date.toLocaleDateString()} ${rD.date.toLocaleTimeString()}</p><p>Customer: ${rD.customerName}</p>${rD.customerPhone ? `<p>Phone: ${rD.customerPhone}</p>` : ''}<div class="items">`; rD.items.forEach(i => { pH += `<div class="item-line"><span>${i.name}</span><span>${i.quantity} ${i.unit || 'Pcs'}</span><span>${formatCurrency(i.price * i.quantity)}</span></div>`; }); pH += `</div><div class="totals"><p>Subtotal: ${formatCurrency(rD.subtotal)}</p><p><strong>Total: ${formatCurrency(rD.total)}</strong></p></div><p style="text-align:center;margin-top:10px;">Thank you!</p><div class="receipt-footer"><p style="font-weight:bold;">Software lazycarts</p><div class="wa-container"><svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="#25D366" viewBox="0 0 16 16" style="vertical-align:middle;display:inline-block;"><path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.067-.315-.099-.447.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.099-.832-.307-1.586-.98-.587-.525-.983-1.173-1.098-1.37-.114-.197-.012-.304.086-.402.088-.088.197-.232.296-.348.1-.116.133-.197.197-.329.066-.133.033-.248-.016-.348-.05-.099-.447-1.076-.612-1.47-.16-.386-.324-.334-.447-.34-.114-.006-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.675-.691 1.646 0 .971.706 1.909.805 2.04.099.133 1.39 2.122 3.367 2.975.47.203.837.324 1.124.416.473.15.903.129 1.243.078.379-.057 1.17-.478 1.336-.94.166-.462.166-.857.116-.94-.05-.083-.182-.133-.38-.232z"/></svg> <span>03297183510</span></div></div></body></html>`; const pW = window.open('', '_blank'); pW.document.write(pH); pW.document.close(); pW.focus(); pW.print(); }


// ===================================
// === 6. EXPENSES PAGE LOGIC
// ===================================
function attachExpensesListeners() { if (addExpenseForm) addExpenseForm.addEventListener('submit', handleAddExpense); if (expensesTableBody) expensesTableBody.addEventListener('click', handleExpensesTableClick); }
function handleAddExpense(e) { /* ... Same logic ... */ e.preventDefault(); const t = document.getElementById('expense-title')?.value; const a = parseFloat(document.getElementById('expense-amount')?.value); const c = document.getElementById('expense-category')?.value; const d = document.getElementById('expense-date')?.value; if (!t || isNaN(a) || !d) return alert('Fill fields.'); if (!currentUserId || !db) return; db.collection('users').doc(currentUserId).collection('expenses').add({ title: t, amount: a, category: c, date: d, createdAt: firebase.firestore.FieldValue.serverTimestamp() }).then(() => { if (addExpenseForm) addExpenseForm.reset(); }).catch(console.error); }
// js/app.js (REPLACE this function)

// js/app.js (REPLACE this function)

function loadExpenses() {
    // Add checks for necessary elements and Firebase connection
    if (!currentUserId || !expensesTableBody || !db) {
        console.error("loadExpenses cannot run: User not logged in, table body missing, or DB not initialized.");
        if (expensesTableBody) expensesTableBody.innerHTML = '<tr><td colspan="5">Error loading expense data.</td></tr>'; // Show error in table
        return;
    }

    console.log("Setting up expense listener..."); // Debug line
    db.collection('users').doc(currentUserId).collection('expenses').orderBy('date','desc').limit(100) // Limit initial load if needed
      .onSnapshot((querySnapshot) => { // Arrow function for snapshot data

        console.log(`Expense listener update: ${querySnapshot.size} expenses.`); // Debug line
        expensesTableBody.innerHTML = ''; // Clear the table body first
        allExpenses = []; // Clear the global expense list (for reports)

        if (querySnapshot.empty) {
            console.log("No expenses found in Firestore."); // Debug line
            expensesTableBody.innerHTML = '<tr><td colspan="5">No expenses found. Add one using the form above.</td></tr>';

            // --- Set Flag & Check ---
            if (!initialExpensesLoaded) initialExpensesLoaded = true; // Set flag on first load (even if empty)
            // Call main updates IF all data is now loaded
            if (initialProductsLoaded && initialSalesLoaded && initialExpensesLoaded) {
                 console.log("Expenses loaded (empty). Rendering UI.");
                 updateDashboard();
                 generateReport();
            }
            // --- End Changes ---

            return; // Stop processing if empty
        }

        // Loop through each expense document in the snapshot
        querySnapshot.forEach((doc) => {
            const ex=doc.data(); const exId=doc.id;
            allExpenses.push({ id: exId, ...ex }); // Add expense to global list

            const r=document.createElement('tr');
            // Populate the row's HTML content
            r.innerHTML = `
                <td>${ex.date||'N/A'}</td>
                <td>${ex.title||'N/A'}</td>
                <td>${ex.category||'-'}</td>
                <td>${formatCurrency(ex.amount)}</td> <td>
                    <button class="btn-delete" data-id="${exId}"><i class="fas fa-trash"></i></button>
                    </td>`;
            // Append the newly created row to the table body
            expensesTableBody.appendChild(r);
        }); // End of loop through expenses

        console.log(`Processed ${allExpenses.length} expenses.`); // Debug line

        // --- Set Flag & Check ---
        if (!initialExpensesLoaded) initialExpensesLoaded = true; // Set flag after processing
        // Call main updates IF all data is now loaded
        if (initialProductsLoaded && initialSalesLoaded && initialExpensesLoaded) {
             console.log("Expenses loaded. Rendering UI.");
             updateDashboard();
             generateReport();
        }
        // --- End Changes ---

    }, (error) => { // Add error handling for the listener itself
        console.error("Error fetching expenses snapshot:", error);
        expensesTableBody.innerHTML = '<tr><td colspan="5">Error loading expenses. Check console for details.</td></tr>'; // Show error in table
         // Still try to trigger check even on error
         if (!initialExpensesLoaded) initialExpensesLoaded = true; // Mark as 'attempted'
         // Call main updates IF all data is now loaded
         if (initialProductsLoaded && initialSalesLoaded && initialExpensesLoaded) {
            console.warn("Rendering UI after expense load error.");
            updateDashboard();
            generateReport();
         }
    }); // End of onSnapshot listener
}
function handleExpensesTableClick(e) { if (e.target.closest('.btn-delete')) { const exId = e.target.closest('.btn-delete').getAttribute('data-id'); if (exId && confirm('Delete expense?')) db.collection('users').doc(currentUserId).collection('expenses').doc(exId).delete().then(() => showToast('Expense deleted!', 'success')).catch((err) => { console.error(err); showToast('Error deleting expense.', 'error'); }); } }


// ===================================
// === 7. REPORTS PAGE LOGIC
// ===================================
const reportPresetSelect = document.getElementById('report-preset-select');
const statTotalReturns = document.getElementById('stat-total-returns');
const statNetRevenue = document.getElementById('stat-net-revenue');
const downloadFullLedgerPdfBtn = document.getElementById('download-full-ledger-pdf-btn');

let reportMasterLedgerData = [];

function attachReportsListeners() {
    if (reportFilterBtn) reportFilterBtn.addEventListener('click', generateReport);
    if (reportPresetSelect) reportPresetSelect.addEventListener('change', handleReportPresetChange);
    if (downloadFullLedgerPdfBtn) downloadFullLedgerPdfBtn.addEventListener('click', downloadMasterLedgerPDF);
}

function handleReportPresetChange() {
    const val = reportPresetSelect ? reportPresetSelect.value : 'all';
    const sDInput = document.getElementById('report-start-date');
    const eDInput = document.getElementById('report-end-date');

    if (val === 'custom') return;

    let endDate = new Date();
    let startDate = new Date();
    endDate.setHours(23, 59, 59, 999);

    if (val === 'today') {
        startDate.setHours(0, 0, 0, 0);
    } else if (val === '7d') {
        startDate.setDate(endDate.getDate() - 6);
        startDate.setHours(0, 0, 0, 0);
    } else if (val === '1m') {
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
    } else if (val === '3m') {
        startDate.setMonth(endDate.getMonth() - 3);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
    } else if (val === '6m') {
        startDate.setMonth(endDate.getMonth() - 6);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
    } else if (val === '12m') {
        startDate.setMonth(0, 1);
        startDate.setHours(0, 0, 0, 0);
    } else if (val === 'all') {
        if (sDInput) sDInput.value = '';
        if (eDInput) eDInput.value = '';
        generateReport();
        return;
    }

    if (sDInput) sDInput.value = startDate.toISOString().split('T')[0];
    if (eDInput) eDInput.value = endDate.toISOString().split('T')[0];
    generateReport();
}

function loadReportsData() {
    if (!currentUserId || !db) {
        console.error("loadReportsData cannot run: User not logged in or DB not initialized.");
        if (reportLedgerBody) reportLedgerBody.innerHTML = '<tr><td colspan="8">Error loading sales data for reports.</td></tr>';
        return;
    }

    db.collection('users').doc(currentUserId).collection('sales')
      .orderBy('createdAt', 'desc')
      .onSnapshot((querySnapshot) => {
        allSales = [];
        querySnapshot.forEach((doc) => {
            allSales.push({ id: doc.id, ...doc.data() });
        });

        if (!initialSalesLoaded) initialSalesLoaded = true;
        if (initialProductsLoaded && initialSalesLoaded && initialExpensesLoaded) {
             updateDashboard();
             generateReport();
        }
    }, (error) => {
        console.error("Error fetching sales snapshot for reports:", error);
        if (!initialSalesLoaded) initialSalesLoaded = true;
        if (initialProductsLoaded && initialSalesLoaded && initialExpensesLoaded) {
            updateDashboard();
            generateReport();
        }
    });
}

function generateReport() {
    if (!statTotalRevenue || !reportLedgerBody) return;
    console.log('Generating A-to-Z Master Report...');

    const sD = reportStartDate ? reportStartDate.value : '';
    const eD = reportEndDate ? reportEndDate.value : '';

    let startDate = sD ? new Date(sD + 'T00:00:00') : null;
    let endDate = eD ? new Date(eD + 'T23:59:59') : null;

    function parseDocDate(d) {
        if (!d) return new Date();
        if (typeof d.toDate === 'function') return d.toDate();
        if (d instanceof Date) return d;
        if (typeof d === 'string' || typeof d === 'number') {
            const parsed = new Date(d);
            if (!isNaN(parsed.getTime())) return parsed;
        }
        return new Date();
    }

    // --- Combine POS Sales + Dispatched Order Taker Sales ---
    const combinedSales = [...allSales];
    (typeof allOrderTakerOrders !== 'undefined' ? allOrderTakerOrders : []).forEach(oto => {
        if (oto.status === 'Completed') {
            const otoDate = parseDocDate(oto.createdAt);
            const existsInSales = allSales.some(s => {
                if (s.orderTakerOrderId === oto.id) return true;
                const sDate = parseDocDate(s.createdAt);
                return s.customerName === oto.customerName && Math.abs(sDate - otoDate) < 60000;
            });
            if (!existsInSales) {
                combinedSales.push({
                    id: oto.id,
                    total: Number(oto.total) || 0,
                    customerName: oto.customerName,
                    items: (oto.items || []).map(it => {
                        const p = allProducts.find(prod => prod.id === it.id);
                        return {
                            id: it.id,
                            name: it.name,
                            price: Number(it.sellPrice) || 0,
                            buyPrice: Number(it.buyPrice) || (p ? Number(p.buyPrice) || 0 : 0),
                            quantity: Number(it.quantity) || 1
                        };
                    }),
                    createdAt: oto.createdAt,
                    type: 'Order Taker Dispatch'
                });
            }
        }
    });

    // Filter by Date Range
    const filteredSales = combinedSales.filter(s => {
        if (!startDate || !endDate) return true;
        const d = parseDocDate(s.createdAt);
        return d >= startDate && d <= endDate;
    });

    const filteredExpenses = allExpenses.filter(ex => {
        if (!startDate || !endDate) return true;
        const dP = ex.date ? ex.date.split('-') : [];
        const exDt = (dP.length === 3) ? new Date(dP[0], dP[1] - 1, dP[2]) : null;
        return exDt && exDt >= startDate && exDt <= endDate;
    });

    const filteredReturns = (typeof allReturns !== 'undefined' ? allReturns : []).filter(r => {
        if (!startDate || !endDate) return true;
        const d = parseDocDate(r.createdAt);
        return d >= startDate && d <= endDate;
    });

    // Totals Calculations
    let grossSalesVal = 0;
    let salesCOGSVal = 0;
    let returnsVal = 0;
    let returnCOGSVal = 0;
    let expensesVal = 0;

    reportMasterLedgerData = [];

    // Process Sales
    filteredSales.forEach(s => {
        const sTotal = Number(s.total) || 0;
        grossSalesVal += sTotal;

        let itemCogs = 0;
        const itemDesc = (s.items || []).map(i => {
            const bP = Number(i.buyPrice) || 0;
            const q = Number(i.quantity) || 1;
            itemCogs += (bP * q);
            return `${i.name} (x${q} @ ${formatCurrency(i.price)})`;
        }).join(', ');

        salesCOGSVal += itemCogs;
        const sDate = parseDocDate(s.createdAt);

        reportMasterLedgerData.push({
            timestamp: sDate,
            dateStr: sDate.toLocaleDateString(),
            timeStr: sDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: s.type || 'POS Sale',
            customer: s.customerName || 'Shop Customer',
            itemsSummary: itemDesc || 'Sale Items',
            revenue: sTotal,
            returnAmt: 0,
            cogs: itemCogs,
            expense: 0,
            netImpact: sTotal - itemCogs
        });
    });

    // Process Returns
    filteredReturns.forEach(r => {
        const refAmt = Number(r.refundAmount) || 0;
        returnsVal += refAmt;

        const p = allProducts.find(prod => prod.id === r.productId);
        const bPrice = p ? (Number(p.buyPrice) || 0) : (Number(r.unitPrice) || 0);
        const rCogs = bPrice * (Number(r.quantity) || 1);
        returnCOGSVal += rCogs;

        const rDate = parseDocDate(r.createdAt);

        reportMasterLedgerData.push({
            timestamp: rDate,
            dateStr: rDate.toLocaleDateString(),
            timeStr: rDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: 'Sales Return',
            customer: r.customerName || 'Shop Customer',
            itemsSummary: `${r.productName || 'Returned Product'} (x${r.quantity || 1} @ ${formatCurrency(r.unitPrice || 0)})`,
            revenue: -refAmt,
            returnAmt: refAmt,
            cogs: -rCogs,
            expense: 0,
            netImpact: -(refAmt - rCogs)
        });
    });

    // Process Expenses
    filteredExpenses.forEach(ex => {
        const amt = Number(ex.amount) || 0;
        expensesVal += amt;

        const dP = ex.date ? ex.date.split('-') : [];
        const exDt = (dP.length === 3) ? new Date(dP[0], dP[1] - 1, dP[2]) : new Date();

        reportMasterLedgerData.push({
            timestamp: exDt,
            dateStr: exDt.toLocaleDateString(),
            timeStr: '09:00 AM',
            type: 'Expense',
            customer: ex.category || 'OpEx',
            itemsSummary: ex.title || 'Expense',
            revenue: 0,
            returnAmt: 0,
            cogs: 0,
            expense: amt,
            netImpact: -amt
        });
    });

    const netRevenueVal = grossSalesVal - returnsVal;
    const netCOGSVal = Math.max(0, salesCOGSVal - returnCOGSVal);
    const grossProfitVal = netRevenueVal - netCOGSVal;
    const netProfitVal = grossProfitVal - expensesVal;

    // Render Stat Cards
    statTotalRevenue.textContent = formatCurrency(grossSalesVal);
    if (statTotalReturns) statTotalReturns.textContent = formatCurrency(returnsVal);
    if (statNetRevenue) statNetRevenue.textContent = formatCurrency(netRevenueVal);
    statCOGS.textContent = formatCurrency(netCOGSVal);
    statGrossProfit.textContent = formatCurrency(grossProfitVal);
    statTotalExpenses.textContent = formatCurrency(expensesVal);
    statNetProfit.textContent = formatCurrency(netProfitVal);

    statNetProfit.classList.remove('profit', 'loss');
    if (netProfitVal > 0) statNetProfit.classList.add('profit');
    else if (netProfitVal < 0) statNetProfit.classList.add('loss');

    // Render Master Ledger Table
    reportLedgerBody.innerHTML = '';
    if (reportMasterLedgerData.length === 0) {
        reportLedgerBody.innerHTML = '<tr><td colspan="8">No transaction data recorded for this period.</td></tr>';
        return;
    }

    reportMasterLedgerData.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

    reportMasterLedgerData.forEach(item => {
        const tr = document.createElement('tr');
        const revColor = item.type.includes('Return') ? 'var(--danger-color)' : item.revenue > 0 ? '#25D366' : 'var(--text-color)';

        tr.innerHTML = `
            <td><strong>${item.dateStr}</strong><br><small style="color:var(--text-color-muted);">${item.timeStr}</small></td>
            <td><span style="font-weight:bold; font-size:0.85rem; padding:3px 8px; border-radius:10px; background:rgba(255,255,255,0.08);">${item.type}</span></td>
            <td><strong>${item.customer}</strong></td>
            <td><small>${item.itemsSummary}</small></td>
            <td style="color:${revColor}; font-weight:bold;">${formatCurrency(item.revenue || item.returnAmt)}</td>
            <td>${formatCurrency(item.cogs)}</td>
            <td style="color:var(--danger-color);">${formatCurrency(item.expense)}</td>
            <td style="font-weight:bold; color:${item.netImpact >= 0 ? '#25D366' : 'var(--danger-color)'};">${formatCurrency(item.netImpact)}</td>
        `;
        reportLedgerBody.appendChild(tr);
    });
}

function downloadMasterLedgerPDF() {
    if (reportMasterLedgerData.length === 0) {
        return showToast("No ledger data available to export.", "warning");
    }

    const now = new Date();
    const dateStr = now.toLocaleDateString();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const sD = reportStartDate ? reportStartDate.value : 'Beginning';
    const eD = reportEndDate ? reportEndDate.value : 'Today';

    const grossSales = statTotalRevenue ? statTotalRevenue.textContent : '$0.00';
    const returnsVal = statTotalReturns ? statTotalReturns.textContent : '$0.00';
    const netRevenue = statNetRevenue ? statNetRevenue.textContent : '$0.00';
    const cogsVal = statCOGS ? statCOGS.textContent : '$0.00';
    const grossProfit = statGrossProfit ? statGrossProfit.textContent : '$0.00';
    const expensesVal = statTotalExpenses ? statTotalExpenses.textContent : '$0.00';
    const netProfit = statNetProfit ? statNetProfit.textContent : '$0.00';

    let tableRows = '';
    reportMasterLedgerData.forEach((row, idx) => {
        tableRows += `
            <tr>
                <td>${idx + 1}</td>
                <td><strong>${row.dateStr}</strong><br><small>${row.timeStr}</small></td>
                <td>${row.type}</td>
                <td><strong>${row.customer}</strong></td>
                <td><small>${row.itemsSummary}</small></td>
                <td>${formatCurrency(row.revenue)}</td>
                <td>${formatCurrency(row.cogs)}</td>
                <td>${formatCurrency(row.expense)}</td>
                <td><strong>${formatCurrency(row.netImpact)}</strong></td>
            </tr>
        `;
    });

    let pH = `
    <html>
    <head>
        <title>Business Master Financial Ledger - ${dateStr}</title>
        <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 20px; font-size: 10pt; color: #333; }
            .header-box { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
            h2, h4 { margin: 4px 0; }
            .summary-box { display: flex; flex-wrap: wrap; justify-content: space-between; background: #f8f9fa; border: 1px solid #ddd; padding: 12px; border-radius: 6px; margin-bottom: 20px; }
            .summary-item { text-align: center; flex: 1; min-width: 110px; padding: 4px; }
            .summary-item label { font-size: 8pt; color: #666; display: block; text-transform: uppercase; }
            .summary-item strong { font-size: 11pt; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #ddd; padding: 7px 8px; text-align: left; vertical-align: top; font-size: 9pt; }
            th { background-color: #eee; font-weight: bold; }
            .footer { text-align: center; margin-top: 30px; padding-top: 10px; border-top: 1px dashed #777; font-size: 9pt; color: #555; }
            .wa-container { display: inline-flex; align-items: center; justify-content: center; gap: 4px; margin-top: 2px; }
        </style>
    </head>
    <body>
        <div class="header-box">
            <h2>${currentUserSettings.businessName || 'LazyPOS-ERP Store'}</h2>
            <p>${currentUserSettings.businessAddress || ''} | ${currentUserSettings.businessPhone || ''}</p>
            <h4>COMPLETE A-TO-Z BUSINESS FINANCIAL MASTER LEDGER</h4>
            <p style="font-weight:bold; color:#007bff; margin-top:4px;">Period: ${sD} to ${eD} | Printed: ${dateStr} at ${timeStr}</p>
        </div>

        <div class="summary-box">
            <div class="summary-item"><label>Gross Sales</label><strong>${grossSales}</strong></div>
            <div class="summary-item"><label>Sales Returns</label><strong style="color:red;">${returnsVal}</strong></div>
            <div class="summary-item"><label>Net Revenue</label><strong style="color:green;">${netRevenue}</strong></div>
            <div class="summary-item"><label>Net COGS</label><strong>${cogsVal}</strong></div>
            <div class="summary-item"><label>Gross Profit</label><strong>${grossProfit}</strong></div>
            <div class="summary-item"><label>Expenses</label><strong style="color:red;">${expensesVal}</strong></div>
            <div class="summary-item"><label>Net Profit</label><strong style="color:#25D366; font-size:12pt;">${netProfit}</strong></div>
        </div>

        <table>
            <thead>
                <tr>
                    <th>#</th>
                    <th>Date & Time</th>
                    <th>Type</th>
                    <th>Customer / Note</th>
                    <th>Items & Rates</th>
                    <th>Revenue</th>
                    <th>COGS</th>
                    <th>Expense</th>
                    <th>Net Profit Impact</th>
                </tr>
            </thead>
            <tbody>
                ${tableRows}
            </tbody>
        </table>

        <div class="footer">
            <p style="font-weight:bold;">Software lazycarts</p>
            <div class="wa-container">
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="#25D366" viewBox="0 0 16 16" style="vertical-align:middle;display:inline-block;"><path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.067-.315-.099-.447.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.099-.832-.307-1.586-.98-.587-.525-.983-1.173-1.098-1.37-.114-.197-.012-.304.086-.402.088-.088.197-.232.296-.348.1-.116.133-.197.197-.329.066-.133.033-.248-.016-.348-.05-.099-.447-1.076-.612-1.47-.16-.386-.324-.334-.447-.34-.114-.006-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.675-.691 1.646 0 .971.706 1.909.805 2.04.099.133 1.39 2.122 3.367 2.975.47.203.837.324 1.124.416.473.15.903.129 1.243.078.379-.057 1.17-.478 1.336-.94.166-.462.166-.857.116-.94-.05-.083-.182-.133-.38-.232z"/></svg> <span>03297183510</span>
            </div>
        </div>
    </body>
    </html>
    `;

    const pW = window.open('', '_blank');
    pW.document.write(pH);
    pW.document.close();
    pW.focus();
    pW.print();
}


// ===================================
// === 8. DASHBOARD LOGIC (Includes Charts)
// ===================================
function attachDashboardListeners() {
    if (dashboardDateRangeSelect) {
        dashboardDateRangeSelect.addEventListener('change', () => {
            const customContainer = document.getElementById('dashboard-custom-date-container');
            if (customContainer) {
                if (dashboardDateRangeSelect.value === 'custom') {
                    customContainer.style.display = 'inline-flex';
                } else {
                    customContainer.style.display = 'none';
                    updateDashboard();
                }
            } else {
                updateDashboard();
            }
        });
    }
    const applyBtn = document.getElementById('dash-custom-apply-btn');
    if (applyBtn) {
        applyBtn.addEventListener('click', updateDashboard);
    }
}

function updateDashboard() {
    if (!currentUserId || !dashboardMainGrid || !dashStatTotalProducts || !lowStockBody) {
        console.log("Dashboard elements not ready, skipping update.");
        return;
    }
    console.log("Updating dashboard...");

    const range = dashboardDateRangeSelect ? dashboardDateRangeSelect.value : 'today';
    let startDate = new Date();
    let endDate = new Date();
    endDate.setHours(23, 59, 59, 999);

    if (range === 'custom') {
        const startInput = document.getElementById('dash-custom-start-date');
        const endInput = document.getElementById('dash-custom-end-date');
        if (startInput && startInput.value) {
            const [sY, sM, sD] = startInput.value.split('-').map(Number);
            startDate = new Date(sY, sM - 1, sD, 0, 0, 0, 0);
        } else {
            startDate.setHours(0, 0, 0, 0);
        }
        if (endInput && endInput.value) {
            const [eY, eM, eD] = endInput.value.split('-').map(Number);
            endDate = new Date(eY, eM - 1, eD, 23, 59, 59, 999);
        }
    } else {
        switch (range) {
            case 'today':
                startDate.setHours(0, 0, 0, 0);
                break;
            case 'yesterday':
                startDate = new Date();
                startDate.setDate(startDate.getDate() - 1);
                startDate.setHours(0, 0, 0, 0);
                endDate = new Date();
                endDate.setDate(endDate.getDate() - 1);
                endDate.setHours(23, 59, 59, 999);
                break;
            case '1m':
                startDate.setDate(1);
                startDate.setHours(0, 0, 0, 0);
                break;
            case '3m':
                startDate = new Date(endDate);
                startDate.setMonth(endDate.getMonth() - 3);
                startDate.setDate(1);
                startDate.setHours(0, 0, 0, 0);
                break;
            case '6m':
                startDate = new Date(endDate);
                startDate.setMonth(endDate.getMonth() - 6);
                startDate.setDate(1);
                startDate.setHours(0, 0, 0, 0);
                break;
            case '12m':
                startDate = new Date(endDate);
                startDate.setMonth(endDate.getMonth() - 12);
                startDate.setDate(1);
                startDate.setHours(0, 0, 0, 0);
                break;
            case '7d':
            default:
                startDate.setDate(endDate.getDate() - 6);
                startDate.setHours(0, 0, 0, 0);
                break;
        }
    }
    const startDateString = getLocalDateStr(startDate);
    const endDateString = getLocalDateStr(endDate);

    function parseFirestoreDate(d) {
        if (!d) return new Date(); // Default to current time if serverTimestamp is pending locally
        if (typeof d.toDate === 'function') return d.toDate();
        if (d instanceof Date) return d;
        if (typeof d === 'string') {
            if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
                const [y, m, day] = d.split('-').map(Number);
                return new Date(y, m - 1, day, 12, 0, 0); // Noon local time
            }
            const parsed = new Date(d);
            if (!isNaN(parsed.getTime())) return parsed;
        }
        if (typeof d === 'number') {
            const parsed = new Date(d);
            if (!isNaN(parsed.getTime())) return parsed;
        }
        return new Date();
    }

    // --- Combine POS Sales + Dispatched Order Taker Sales ---
    const combinedSales = [...allSales];
    (typeof allOrderTakerOrders !== 'undefined' ? allOrderTakerOrders : []).forEach(oto => {
        if (oto.status === 'Completed') {
            const otoDate = parseFirestoreDate(oto.createdAt);
            const existsInSales = allSales.some(s => {
                if (s.orderTakerOrderId === oto.id) return true;
                const sDate = parseFirestoreDate(s.createdAt);
                return s.customerName === oto.customerName && Math.abs(sDate - otoDate) < 60000;
            });
            if (!existsInSales) {
                combinedSales.push({
                    id: oto.id,
                    total: Number(oto.total) || 0,
                    customerName: oto.customerName,
                    items: (oto.items || []).map(it => {
                        const p = allProducts.find(prod => prod.id === it.id);
                        return {
                            id: it.id,
                            name: it.name,
                            price: Number(it.sellPrice) || 0,
                            buyPrice: Number(it.buyPrice) || (p ? Number(p.buyPrice) || 0 : 0),
                            quantity: Number(it.quantity) || 1
                        };
                    }),
                    createdAt: oto.createdAt
                });
            }
        }
    });

    // --- Filter Data ---
    const filteredSales = combinedSales.filter(s => {
        const sDt = parseFirestoreDate(s.createdAt);
        return sDt >= startDate && sDt <= endDate;
    });
    const filteredExpenses = allExpenses.filter(ex => {
        const dP = ex.date ? ex.date.split('-') : [];
        const exDt = (dP.length === 3) ? new Date(dP[0], dP[1] - 1, dP[2]) : null;
        return exDt && exDt >= startDate && exDt <= endDate;
    });
    const filteredReturns = (typeof allReturns !== 'undefined' ? allReturns : []).filter(r => {
        const rDt = parseFirestoreDate(r.createdAt);
        return rDt >= startDate && rDt <= endDate;
    });

    // --- Calculate Stats ---
    const totalProducts = allProducts.length;
    const totalStockUnits = allProducts.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
    const totalStockValue = allProducts.reduce((sum, p) => sum + ((Number(p.buyPrice) || 0) * (Number(p.stock) || 0)), 0);

    // *** Corrected Low Stock Filter ***
    const lowStockItems = allProducts.filter(p => {
        const stock = Number(p.stock) || 0; // Ensure stock is a number
        const reorderPt = Number(p.reorderPoint); // Ensure reorder point is a number
        return !isNaN(reorderPt) && reorderPt > 0 && stock <= reorderPt;
    });
    const lowStockCount = lowStockItems.length;

    const totalSalesInRange = filteredSales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
    const totalExpensesInRange = filteredExpenses.reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0);
    const totalReturnsInRange = filteredReturns.reduce((sum, r) => sum + (Number(r.refundAmount) || 0), 0);

    // Calculate COGS (Cost of Goods Sold) for items sold in this period
    let totalCOGSInRange = 0;
    filteredSales.forEach(s => {
        (s.items || []).forEach(it => {
            const qty = Number(it.quantity) || 0;
            let bPrice = Number(it.buyPrice);
            if (isNaN(bPrice) || bPrice <= 0) {
                const p = allProducts.find(prod => prod.id === it.id);
                bPrice = p ? (Number(p.buyPrice) || 0) : 0;
            }
            totalCOGSInRange += (bPrice * qty);
        });
    });

    // Calculate Buy Cost of Returned Items (since they returned back to stock)
    let totalReturnCOGSInRange = 0;
    filteredReturns.forEach(r => {
        const rQty = Number(r.quantity) || 0;
        const p = allProducts.find(prod => prod.id === r.productId);
        const bPrice = p ? (Number(p.buyPrice) || 0) : (Number(r.unitPrice) || 0);
        totalReturnCOGSInRange += (bPrice * rQty);
    });

    // Net COGS = COGS of Sales - COGS of Restocked Returned Goods
    const netCOGSInRange = Math.max(0, totalCOGSInRange - totalReturnCOGSInRange);

    // Khata Settlements in Date Range
    const khataReceivedInRange = (allKhataEntries || []).filter(entry => {
        const dt = parseFirestoreDate(entry.createdAt);
        return entry.type === 'given' && (Number(entry.paidAmount) > 0) && dt >= startDate && dt <= endDate;
    }).reduce((sum, e) => sum + (Number(e.paidAmount) || 0), 0);

    const khataPaidInRange = (allKhataEntries || []).filter(entry => {
        const dt = parseFirestoreDate(entry.createdAt);
        return entry.type === 'taken' && (Number(entry.paidAmount) > 0) && dt >= startDate && dt <= endDate;
    }).reduce((sum, e) => sum + (Number(e.paidAmount) || 0), 0);

    // 1. Net Sales Revenue = Total Sales - Returns Refund + Khata Vasooli
    const netSalesRevenue = (totalSalesInRange - totalReturnsInRange) + khataReceivedInRange;

    // Calculate 1% Paid Software Fees in this period
    const todayStrStr = typeof getTodayDateStr === 'function' ? getTodayDateStr() : new Date().toISOString().split('T')[0];
    const totalPaidSoftwareFeesInRange = (allDailySoftwareFees || []).filter(fee => {
        const feeDateStr = fee.date || fee.id;
        if (!feeDateStr) return false;
        const paid = Number(fee.paidAmount) || (fee.status === 'Paid' ? Number(fee.feeAmount) || 0 : 0);
        if (paid <= 0) return false;
        if (range === 'today' && feeDateStr === todayStrStr) return true;
        const feeDt = parseFirestoreDate(feeDateStr);
        return feeDt >= startDate && feeDt <= endDate;
    }).reduce((sum, f) => {
        const paid = Number(f.paidAmount) || (f.status === 'Paid' ? Number(f.feeAmount) || 0 : 0);
        return sum + paid;
    }, 0);

    // 2. Gross Profit (GP) = (Net Sales Revenue - Net COGS) - Khata Supplier Adaigi (1% Fee NOT deducted from GP)
    const grossProfitInRange = (netSalesRevenue - netCOGSInRange) - khataPaidInRange;

    // 3. Net Profit = Gross Profit (GP) - Expenses - Paid 1% Software Fees
    const netProfitInRange = grossProfitInRange - totalExpensesInRange - totalPaidSoftwareFeesInRange;

    // --- Update Stat Cards ---
    if (dashStatTotalProducts) dashStatTotalProducts.textContent = totalProducts;
    const dashStatTotalStockUnits = document.getElementById('dash-stat-total-stock-units');
    if (dashStatTotalStockUnits) dashStatTotalStockUnits.textContent = totalStockUnits;
    if (dashStatStockValue) dashStatStockValue.textContent = formatCurrency(totalStockValue);
    if (dashStatLowStockCount) dashStatLowStockCount.textContent = lowStockCount; // Update count
    if (dashStatTotalSales) dashStatTotalSales.textContent = formatCurrency(totalSalesInRange);

    // Update Gross Profit (GP) Card
    const dashStatGrossProfit = document.getElementById('dash-stat-gross-profit');
    const dashGPPeriod = document.getElementById('dash-gp-period');
    if (dashStatGrossProfit) {
        dashStatGrossProfit.textContent = formatCurrency(grossProfitInRange);
        dashStatGrossProfit.style.color = grossProfitInRange >= 0 ? '#10b981' : 'var(--danger-color)';
    }
    if (dashGPPeriod && dashboardDateRangeSelect) {
        dashGPPeriod.textContent = `(${(dashboardDateRangeSelect.options[dashboardDateRangeSelect.selectedIndex].text)})`;
    }

    // Update Net Profit Card
    const dashStatNetProfit = document.getElementById('dash-stat-net-profit');
    const dashProfitPeriod = document.getElementById('dash-profit-period');
    if (dashStatNetProfit) {
        dashStatNetProfit.textContent = formatCurrency(netProfitInRange);
        dashStatNetProfit.style.color = netProfitInRange >= 0 ? '#25D366' : 'var(--danger-color)';
    }
    if (dashProfitPeriod && dashboardDateRangeSelect) {
        dashProfitPeriod.textContent = `(${(dashboardDateRangeSelect.options[dashboardDateRangeSelect.selectedIndex].text)})`;
    }

    if (dashStatTotalReturns) dashStatTotalReturns.textContent = formatCurrency(totalReturnsInRange);
    if (dashSalesPeriod && dashboardDateRangeSelect) dashSalesPeriod.textContent = `(${(dashboardDateRangeSelect.options[dashboardDateRangeSelect.selectedIndex].text)})`;
    if (dashReturnsPeriod && dashboardDateRangeSelect) dashReturnsPeriod.textContent = `(${(dashboardDateRangeSelect.options[dashboardDateRangeSelect.selectedIndex].text)})`;

    // --- Update Remaining Stock Table ---
    const remainingStockBody = document.getElementById('remaining-stock-body');
    if (remainingStockBody) {
        remainingStockBody.innerHTML = '';
        if (allProducts.length === 0) {
            remainingStockBody.innerHTML = '<tr><td colspan="4" class="muted-text">No products in inventory.</td></tr>';
        } else {
            const sortedProducts = [...allProducts].sort((a, b) => (Number(a.stock) || 0) - (Number(b.stock) || 0));
            sortedProducts.forEach(item => {
                const stock = Number(item.stock) || 0;
                const reorderPt = Number(item.reorderPoint) || 0;

                let statusBadge = '<span style="color:#25D366; font-weight:600;"><i class="fas fa-check-circle"></i> In Stock</span>';
                if (stock <= 0) {
                    statusBadge = '<span style="color:var(--danger-color); font-weight:600;"><i class="fas fa-times-circle"></i> Out of Stock</span>';
                } else if (reorderPt > 0 && stock <= reorderPt) {
                    statusBadge = '<span style="color:var(--warning-color); font-weight:600;"><i class="fas fa-exclamation-triangle"></i> Low Stock</span>';
                }

                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><strong>${item.name || 'N/A'}</strong></td>
                    <td><span style="font-weight:bold; font-size:1.05em; color:${stock <= 0 ? 'var(--danger-color)' : 'var(--text-color-primary)'};">${stock}</span> units</td>
                    <td>${formatCurrency(item.sellPrice)}</td>
                    <td>${statusBadge}</td>
                `;
                remainingStockBody.appendChild(row);
            });
        }
    }

    // --- Update Low Stock Table ---
    lowStockBody.innerHTML = ''; // Clear table
    if (lowStockItems.length === 0) {
        lowStockBody.innerHTML = '<tr><td colspan="3" class="muted-text">All stock levels okay.</td></tr>';
    } else {
        lowStockItems.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.name || 'N/A'}</td>
                <td>${item.stock}</td>
                <td>${item.reorderPoint}</td>
            `;
            lowStockBody.appendChild(row);
        });
    }

    // --- Generate Charts ---
    // generateDashboardSalesChart(filteredSales, startDate, endDate);
    generateDashboardProfitExpenseChart(filteredSales, filteredExpenses, startDate, endDate); // <-- NAYA CALL
    generateDashboardExpensesChart(filteredExpenses);

    // --- Generate Activity Feed ---
    generateActivityFeed();
}
// js/app.js (REPLACE this function)

// --- Dashboard Sales Chart ---
// js/app.js (REPLACE the old generateDashboardSalesChart function with this)

// --- Dashboard Profit vs Expense Chart ---
// js/app.js (REPLACE this function)

// --- Dashboard Profit vs Expense Chart ---
// js/app.js (REPLACE this function)

// --- Dashboard Profit vs Expense Chart ---
function generateDashboardProfitExpenseChart(salesData, expensesData, startDate, endDate) {
    const chartCanvas = dashboardSalesChartCanvas;
    let targetChart = dashboardSalesChart;

    if (!chartCanvas) return console.log("Dashboard chart canvas not found");

    function parseDocDate(d) {
        if (!d) return new Date();
        if (typeof d.toDate === 'function') return d.toDate();
        if (d instanceof Date) return d;
        if (typeof d === 'string' || typeof d === 'number') {
            const parsed = new Date(d);
            if (!isNaN(parsed.getTime())) return parsed;
        }
        return new Date();
    }

    const dataByDay = {};
    let safeStartDate = new Date(startDate);
    let safeEndDate = new Date(endDate);
    safeStartDate.setHours(0, 0, 0, 0);
    safeEndDate.setHours(23, 59, 59, 999);

    let tempDate = new Date(safeStartDate);
    while (tempDate <= safeEndDate) {
        dataByDay[tempDate.toISOString().slice(0, 10)] = { profit: 0, sales: 0, expense: 0 };
        tempDate.setDate(tempDate.getDate() + 1);
    }

    salesData.forEach(sale => {
        const saleDate = parseDocDate(sale.createdAt);
        if (saleDate && saleDate >= safeStartDate && saleDate <= safeEndDate) {
            const dayKey = saleDate.toISOString().slice(0, 10);
            if (dataByDay.hasOwnProperty(dayKey)) {
                let saleProfit = 0;
                let saleRevenue = Number(sale.total) || 0;

                (sale.items || []).forEach(item => {
                    const p = allProducts.find(prod => prod.id === item.id);
                    const itemBuyPrice = Number(item.buyPrice) || (p ? Number(p.buyPrice) || 0 : 0);
                    const itemSellPrice = Number(item.price) || 0;
                    const itemQuantity = Number(item.quantity) || 1;

                    saleProfit += (itemSellPrice - itemBuyPrice) * itemQuantity;
                });

                dataByDay[dayKey].profit += saleProfit;
                dataByDay[dayKey].sales += saleRevenue;
            }
        }
    });

    expensesData.forEach(expense => {
        const dateParts = expense.date ? expense.date.split('-') : [];
        const expenseDate = (dateParts.length === 3) ? new Date(dateParts[0], dateParts[1] - 1, dateParts[2]) : null;
        if (expenseDate && expenseDate >= safeStartDate && expenseDate <= safeEndDate) {
            const dayKey = expenseDate.toISOString().slice(0, 10);
            if (dataByDay.hasOwnProperty(dayKey)) {
                dataByDay[dayKey].expense += (Number(expense.amount) || 0);
            }
        }
    });

    const labels = Object.keys(dataByDay).map(dateString => {
        const date = new Date(dateString);
        return date.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' });
    });
    const profitDataPoints = Object.values(dataByDay).map(day => day.profit);
    const salesDataPoints = Object.values(dataByDay).map(day => day.sales);
    const expenseDataPoints = Object.values(dataByDay).map(day => day.expense);

    const chartDataConfig = {
        labels: labels,
        datasets: [
            { label: 'Total Sales', data: salesDataPoints, borderColor: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.1)', fill: false, tension: 0.3 },
            { label: 'Gross Profit', data: profitDataPoints, borderColor: '#25D366', backgroundColor: 'rgba(37, 211, 102, 0.1)', fill: true, tension: 0.3 },
            { label: 'Expenses', data: expenseDataPoints, borderColor: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)', fill: false, tension: 0.3 }
        ]
    };
    const chartOptionsConfig = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
            legend: { display: true, position: 'top' },
            tooltip: { callbacks: { label: function (c) { return `${c.dataset.label}: ${formatCurrency(c.parsed.y)}`; } } }
        },
        scales: {
            x: { grid: { display: false } },
            y: { beginAtZero: true, grid: { color: 'rgba(128, 128, 128, 0.1)' }, ticks: { callback: function (v) { return formatCurrency(v); } } }
        },
        animation: { duration: 400, easing: 'easeOutCubic' }
    };

    if (!targetChart) {
        try {
            const ctx = chartCanvas.getContext('2d');
            targetChart = new Chart(ctx, { type: 'line', data: chartDataConfig, options: chartOptionsConfig });
            dashboardSalesChart = targetChart;
        } catch (chartError) {
            console.error("Error initializing P/E chart:", chartError);
            return;
        }
    } else {
        targetChart.data = chartDataConfig;
        targetChart.options = chartOptionsConfig;
        targetChart.update();
    }

    // Update period text
    if (dashSalesChartPeriod && dashboardDateRangeSelect) {
        dashSalesChartPeriod.textContent = `(${(dashboardDateRangeSelect.options[dashboardDateRangeSelect.selectedIndex].text)})`;
    }
}
function generateDashboardExpensesChart(expensesData) { /* ... Same logic ... */ if (!dashboardExpensesChartCanvas) return; if (!dashboardExpensesChart) { const ctx = dashboardExpensesChartCanvas.getContext('2d'); dashboardExpensesChart = new Chart(ctx, { type: 'pie', data: { labels: [], datasets: [{ label: 'Expenses', data: [], backgroundColor: ['#3b82f6', '#10b981', '#f97316', '#ef4444', '#a855f7', '#eab308', '#ff80ed', '#fdba74', '#fca5a5', '#6ee7b7'], hoverOffset: 4 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } } }); } const catTot = {}; expensesData.forEach(ex => { const cat = ex.category || 'Uncategorized'; catTot[cat] = (catTot[cat] || 0) + ex.amount; }); const labels = Object.keys(catTot); const data = Object.values(catTot); dashboardExpensesChart.data.labels = labels; dashboardExpensesChart.data.datasets[0].data = data; dashboardExpensesChart.update(); if (dashExpensesChartPeriod && dashboardDateRangeSelect) dashExpensesChartPeriod.textContent = `(${(dashboardDateRangeSelect.options[dashboardDateRangeSelect.selectedIndex].text)})`; }
function generateActivityFeed() { /* ... Same logic ... */ if (!activityFeedContent) return; const rA = []; const ago = new Date(); ago.setDate(ago.getDate() - 7); allSales.slice(0, 50).forEach(s => { const sD = s.createdAt?.toDate(); if (sD && sD >= ago) { rA.push({ type: 'Sale', description: `Sale: ${formatCurrency(s.total)} to ${s.customerName || 'N/A'}`, date: sD }); } }); allExpenses.slice(0, 50).forEach(ex => { const dP = ex.date.split('-'); const exD = (dP.length === 3) ? new Date(dP[0], dP[1] - 1, dP[2]) : null; if (exD && exD >= ago) { rA.push({ type: 'Expense', description: `Expense: ${ex.title} for ${formatCurrency(ex.amount)}`, date: exD }); } }); rA.sort((a, b) => b.date - a.date); activityFeedContent.innerHTML = ''; if (rA.length === 0) { activityFeedContent.innerHTML = '<p class="muted-text">No activity in last 7 days.</p>'; return; } rA.slice(0, 10).forEach(act => { const actT = act.date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }); const el = document.createElement('p'); el.innerHTML = `<span><i class="fas ${act.type === 'Sale' ? 'fa-arrow-up' : 'fa-arrow-down'}" style="color:${act.type === 'Sale' ? 'var(--success-color)' : 'var(--danger-color)'}; margin-right:5px;"></i>${act.description}</span><span class="activity-time">${act.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ${actT}</span>`; activityFeedContent.appendChild(el); }); }
// Chart update wrappers needed because generateReport passes specific data
function updateProfitLossChart(ledger) { generateDashboardSalesChart(allSales.filter(s => ledger.some(l => l.type === 'Sale' && l.date.getTime() === s.createdAt?.toDate().getTime())), new Date(), new Date()); /* Simplified - Needs proper date passing */ }
function updateExpensePieChart(filteredExpenses) { generateDashboardExpensesChart(filteredExpenses); }


// ===================================
// === 9. CONTACTS PAGE LOGIC
// ===================================
function attachContactsListeners() { if (addContactForm_Contacts) addContactForm_Contacts.addEventListener('submit', handleAddContact); if (contactsTableBody_Contacts) contactsTableBody_Contacts.addEventListener('click', handleContactsTableClick); }
function handleAddContact(e) { /* ... Same logic ... */ e.preventDefault(); const n = document.getElementById('contact-name')?.value; const t = document.getElementById('contact-type')?.value; const em = document.getElementById('contact-email')?.value; const ph = document.getElementById('contact-phone')?.value; if (!n || !t) return alert("Name/Type required."); if (!currentUserId || !db) return; db.collection('users').doc(currentUserId).collection('contacts').add({ name: n, type: t, email: em, phone: ph, createdAt: firebase.firestore.FieldValue.serverTimestamp() }).then(() => { if (addContactForm_Contacts) addContactForm_Contacts.reset(); }).catch(console.error); }
function loadContacts() { /* ... Same logic ... */ if (!currentUserId || !db) return console.error("loadContacts fail"); const tableOk = !!contactsTableBody_Contacts; const invDropOk = !!invoiceCustomerSelect; const poDropOk = !!poSupplierSelect; db.collection('users').doc(currentUserId).collection('contacts').orderBy('name', 'asc').onSnapshot((qS) => { if (tableOk) contactsTableBody_Contacts.innerHTML = ''; if (invDropOk) invoiceCustomerSelect.innerHTML = '<option value="">-- Select --</option>'; if (poDropOk) poSupplierSelect.innerHTML = '<option value="">-- Select --</option>'; allContacts = []; if (qS.empty) { if (tableOk) contactsTableBody_Contacts.innerHTML = '<tr><td colspan="5">No contacts.</td></tr>'; populateOrderTakerCustomerSelect(); return; } qS.forEach((doc) => { const c = doc.data(); const cId = doc.id; allContacts.push({ id: cId, ...c }); if (tableOk) { const r = document.createElement('tr'); r.innerHTML = `<td>${c.name}</td><td>${c.type}</td><td>${c.email || '-'}</td><td>${c.phone || '-'}</td><td><button class="btn-delete" data-id="${cId}"><i class="fas fa-trash"></i></button></td>`; contactsTableBody_Contacts.appendChild(r); } if (invDropOk && c.type === 'Customer') { const opt = document.createElement('option'); opt.value = cId; opt.textContent = c.name; invoiceCustomerSelect.appendChild(opt); } if (poDropOk && c.type === 'Supplier') { const opt = document.createElement('option'); opt.value = cId; opt.textContent = c.name; poSupplierSelect.appendChild(opt); } }); populateOrderTakerCustomerSelect(); }, console.error); }
function handleContactsTableClick(e) { if (e.target.closest('.btn-delete')) { const cId = e.target.closest('.btn-delete').getAttribute('data-id'); if (cId && confirm('Delete contact?')) db.collection('users').doc(currentUserId).collection('contacts').doc(cId).delete().then(() => showToast('Contact deleted!', 'success')).catch((err) => { console.error(err); showToast('Error deleting contact.', 'error'); }); } }

function renderCategoryDatalist() {
    const dl = document.getElementById('category-list');
    if (!dl) return;
    dl.innerHTML = '';
    const categories = Array.from(new Set(allProducts.map(p => p.category ? p.category.trim() : '').filter(Boolean))).sort();
    categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        dl.appendChild(opt);
    });
}

const printDailyCategoryLedgerBtn = document.getElementById('print-daily-category-ledger-btn');
const categorySummaryContainer = document.getElementById('category-summary-container');
const invoicingTodayDateEl = document.getElementById('invoicing-today-date');
const categorySummaryPresetSelect = document.getElementById('category-summary-preset');
const categorySummaryCustomRangeContainer = document.getElementById('category-summary-custom-range');
const categorySummaryStartDateInput = document.getElementById('category-summary-start-date');
const categorySummaryEndDateInput = document.getElementById('category-summary-end-date');
const categorySummaryFilterBtn = document.getElementById('category-summary-filter-btn');

function getCategorySummaryDateRange() {
    const preset = categorySummaryPresetSelect ? categorySummaryPresetSelect.value : 'today';
    const now = new Date();
    let startDate = new Date();
    let endDate = new Date();
    let label = '';

    if (preset === 'today') {
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
        label = 'Today (' + startDate.toLocaleDateString() + ')';
    } else if (preset === 'yesterday') {
        startDate.setDate(startDate.getDate() - 1);
        startDate.setHours(0, 0, 0, 0);
        endDate.setDate(endDate.getDate() - 1);
        endDate.setHours(23, 59, 59, 999);
        label = 'Yesterday (' + startDate.toLocaleDateString() + ')';
    } else if (preset === '7d') {
        startDate.setDate(startDate.getDate() - 6);
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
        label = 'Last 7 Days (' + startDate.toLocaleDateString() + ' - ' + endDate.toLocaleDateString() + ')';
    } else if (preset === '1m') {
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
        label = 'This Month (' + startDate.toLocaleDateString() + ' - ' + endDate.toLocaleDateString() + ')';
    } else if (preset === 'all') {
        startDate = null;
        endDate = null;
        label = 'All Orders Logged (No Date Limit)';
    } else if (preset === 'custom') {
        if (categorySummaryStartDateInput && categorySummaryStartDateInput.value) {
            startDate = new Date(categorySummaryStartDateInput.value + 'T00:00:00');
        } else {
            startDate.setHours(0, 0, 0, 0);
        }
        if (categorySummaryEndDateInput && categorySummaryEndDateInput.value) {
            endDate = new Date(categorySummaryEndDateInput.value + 'T23:59:59.999');
        } else {
            endDate.setHours(23, 59, 59, 999);
        }
        label = 'Custom Range (' + startDate.toLocaleDateString() + ' - ' + endDate.toLocaleDateString() + ')';
    }

    return { startDate, endDate, label };
}

function handleCategoryPresetChange() {
    const val = categorySummaryPresetSelect ? categorySummaryPresetSelect.value : 'today';
    if (categorySummaryCustomRangeContainer) {
        if (val === 'custom') {
            categorySummaryCustomRangeContainer.style.display = 'flex';
        } else {
            categorySummaryCustomRangeContainer.style.display = 'none';
            renderTodayCategorySummaryLedger();
        }
    }
}

function isSameCalendarDay(d1, d2) {
    if (!d1 || !d2) return false;
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
}

function renderTodayCategorySummaryLedger() {
    if (!categorySummaryContainer) return;

    const { startDate, endDate, label } = getCategorySummaryDateRange();
    const preset = categorySummaryPresetSelect ? categorySummaryPresetSelect.value : 'today';

    if (invoicingTodayDateEl) {
        invoicingTodayDateEl.innerHTML = `<i class="far fa-calendar-alt"></i> Period: <strong>${label}</strong>`;
    }

    const filteredItems = [];
    let totalSalesAmount = 0;
    let totalOrdersCount = 0;
    let dispatchedUnitsCount = 0;
    let pendingUnitsCount = 0;

    // Build deduplicated list of orders to avoid double counting delivered Order Taker orders that are saved in allSales
    const processedOrderIds = new Set();

    // 1. Order Taker Field Orders (Primary source for field dispatch demand)
    allOrderTakerOrders.forEach(o => {
        const d = parseDocDate(o.createdAt);
        const inRange = (!startDate || !endDate) || (d && d >= startDate && d <= endDate) || (preset === 'today' && isSameCalendarDay(d, new Date()));
        if (inRange) {
            processedOrderIds.add(o.id);
            totalOrdersCount++;
            const isDispatched = o.status === 'Completed' || o.status === 'Delivered';
            if (o.items && Array.isArray(o.items)) {
                o.items.forEach(i => {
                    const prod = allProducts.find(p => p.id === i.id || (p.name && i.name && p.name.trim().toLowerCase() === i.name.trim().toLowerCase()));
                    const cat = (prod && prod.category && prod.category.trim()) ? prod.category.trim() : (i.category && i.category.trim() ? i.category.trim() : 'General');
                    const sellP = Number(i.sellPrice !== undefined ? i.sellPrice : (i.price !== undefined ? i.price : 0));
                    const qty = Number(i.quantity || 0);
                    filteredItems.push({
                        name: i.name,
                        category: cat,
                        quantity: qty,
                        price: sellP,
                        total: sellP * qty,
                        isDispatched: isDispatched
                    });
                    totalSalesAmount += sellP * qty;
                    if (isDispatched) dispatchedUnitsCount += qty;
                    else pendingUnitsCount += qty;
                });
            }
        }
    });

    // 2. POS Counter Sales & Invoices (Excluding any sale created from an Order Taker order already processed above)
    allSales.forEach(s => {
        if (s.orderTakerOrderId && processedOrderIds.has(s.orderTakerOrderId)) return;
        if (s.id && processedOrderIds.has(s.id)) return;

        const d = parseDocDate(s.createdAt);
        const inRange = (!startDate || !endDate) || (d && d >= startDate && d <= endDate) || (preset === 'today' && isSameCalendarDay(d, new Date()));
        if (inRange) {
            totalOrdersCount++;
            if (s.items && Array.isArray(s.items)) {
                s.items.forEach(i => {
                    const prod = allProducts.find(p => p.id === i.id || (p.name && i.name && p.name.trim().toLowerCase() === i.name.trim().toLowerCase()));
                    const cat = (prod && prod.category && prod.category.trim()) ? prod.category.trim() : (i.category && i.category.trim() ? i.category.trim() : 'General');
                    const qty = Number(i.quantity || 0);
                    const price = Number(i.price || 0);
                    filteredItems.push({
                        name: i.name,
                        category: cat,
                        quantity: qty,
                        price: price,
                        total: price * qty,
                        isDispatched: true
                    });
                    totalSalesAmount += price * qty;
                    dispatchedUnitsCount += qty;
                });
            }
        }
    });

    if (filteredItems.length === 0) {
        categorySummaryContainer.innerHTML = `<p class="muted-text" style="text-align:center; padding: 1.5rem;"><i class="fas fa-info-circle"></i> No sales or field orders found for period: <strong>${label}</strong>.</p>`;
        return;
    }

    const categoryGroup = {};
    let totalUnitsSold = 0;

    filteredItems.forEach(item => {
        totalUnitsSold += item.quantity;
        const catName = item.category || 'General';
        if (!categoryGroup[catName]) {
            categoryGroup[catName] = {
                totalUnits: 0,
                totalAmount: 0,
                products: {}
            };
        }
        categoryGroup[catName].totalUnits += item.quantity;
        categoryGroup[catName].totalAmount += item.total;

        if (!categoryGroup[catName].products[item.name]) {
            categoryGroup[catName].products[item.name] = {
                name: item.name,
                quantity: 0,
                dispatchedQty: 0,
                pendingQty: 0,
                price: item.price,
                total: 0
            };
        }
        categoryGroup[catName].products[item.name].quantity += item.quantity;
        if (item.isDispatched) {
            categoryGroup[catName].products[item.name].dispatchedQty += item.quantity;
        } else {
            categoryGroup[catName].products[item.name].pendingQty += item.quantity;
        }
        categoryGroup[catName].products[item.name].total += item.total;
    });

    let html = `
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
            <div style="background: rgba(90, 145, 224, 0.1); border-left: 4px solid var(--primary-color); padding: 1rem; border-radius: 6px;">
                <span style="font-size:0.85rem; color:var(--text-color-muted);">Total Orders Logged</span>
                <h3 style="margin:4px 0 0 0; color:var(--primary-color);">${totalOrdersCount} Orders</h3>
            </div>
            <div style="background: rgba(37, 211, 102, 0.1); border-left: 4px solid #25D366; padding: 1rem; border-radius: 6px;">
                <span style="font-size:0.85rem; color:var(--text-color-muted);">Total Demand / Dispatch Units</span>
                <h3 style="margin:4px 0 0 0; color:#25D366;">${totalUnitsSold} Units</h3>
                <small style="font-size:0.75rem; color:var(--text-color-secondary);">
                    <span style="color:#25D366; font-weight:bold;">✔️ Dispatched: ${dispatchedUnitsCount}</span> | 
                    <span style="color:#ffb74d; font-weight:bold;">⏳ Pending: ${pendingUnitsCount}</span>
                </small>
            </div>
            <div style="background: rgba(155, 89, 182, 0.1); border-left: 4px solid #9b59b6; padding: 1rem; border-radius: 6px;">
                <span style="font-size:0.85rem; color:var(--text-color-muted);">Total Sales / Demand Amount</span>
                <h3 style="margin:4px 0 0 0; color:#9b59b6;">${formatCurrency(totalSalesAmount)}</h3>
            </div>
        </div>
    `;

    Object.keys(categoryGroup).sort().forEach(catName => {
        const catData = categoryGroup[catName];
        html += `
            <div style="margin-bottom: 1.5rem; border: 1px solid var(--border-color); border-radius: 8px; overflow: hidden;">
                <div style="background: var(--bg-card); padding: 0.8rem 1.2rem; border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap;">
                    <h4 style="margin:0; font-size: 1rem; color: var(--primary-color);"><i class="fas fa-tag"></i> Category: ${catName}</h4>
                    <div style="font-size:0.9rem;">
                        <span style="background: rgba(37,211,102,0.15); color: #25D366; padding: 4px 10px; border-radius: 4px; font-weight: bold; margin-right: 8px;">
                            ${catData.totalUnits} Units
                        </span>
                        <strong style="color:var(--text-color-primary);">${formatCurrency(catData.totalAmount)}</strong>
                    </div>
                </div>
                <div class="table-wrapper">
                    <table style="margin:0;">
                        <thead>
                            <tr>
                                <th>Product Name</th>
                                <th style="text-align:center;">Unit Sell Rate</th>
                                <th style="text-align:center;">Total Units (Dispatched vs Pending)</th>
                                <th style="text-align:right;">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        Object.values(catData.products).forEach(p => {
            html += `
                <tr>
                    <td><strong>${p.name}</strong></td>
                    <td style="text-align:center;">${formatCurrency(p.price)}</td>
                    <td style="text-align:center;">
                        <span style="font-weight:bold; font-size:1.05rem; color:var(--primary-color);">${p.quantity} units</span><br>
                        <small style="font-size:0.75rem;">
                            <span style="color:#25D366; font-weight:bold;">✔️ Dispatched: ${p.dispatchedQty}</span> | 
                            <span style="color:#d35400; font-weight:bold;">⏳ Pending: ${p.pendingQty}</span>
                        </small>
                    </td>
                    <td style="text-align:right;">${formatCurrency(p.total)}</td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    });

    categorySummaryContainer.innerHTML = html;
}

function printDailyCategorySummaryLedger() {
    const { startDate, endDate, label } = getCategorySummaryDateRange();

    const filteredItems = [];
    let totalSalesAmount = 0;
    let totalOrdersCount = 0;

    const processedOrderIds = new Set();

    allOrderTakerOrders.forEach(o => {
        const d = parseDocDate(o.createdAt);
        const inRange = (!startDate || !endDate) || (d && d >= startDate && d <= endDate);
        if (inRange) {
            processedOrderIds.add(o.id);
            totalOrdersCount++;
            if (o.items && Array.isArray(o.items)) {
                o.items.forEach(i => {
                    const prod = allProducts.find(p => p.id === i.id || (p.name && i.name && p.name.trim().toLowerCase() === i.name.trim().toLowerCase()));
                    const cat = (prod && prod.category && prod.category.trim()) ? prod.category.trim() : (i.category && i.category.trim() ? i.category.trim() : 'General');
                    const sellP = Number(i.sellPrice !== undefined ? i.sellPrice : (i.price !== undefined ? i.price : 0));
                    const qty = Number(i.quantity || 0);
                    filteredItems.push({
                        name: i.name,
                        category: cat,
                        quantity: qty,
                        price: sellP,
                        total: sellP * qty
                    });
                    totalSalesAmount += sellP * qty;
                });
            }
        }
    });

    allSales.forEach(s => {
        if (s.orderTakerOrderId && processedOrderIds.has(s.orderTakerOrderId)) return;
        if (s.id && processedOrderIds.has(s.id)) return;

        const d = parseDocDate(s.createdAt);
        const inRange = (!startDate || !endDate) || (d && d >= startDate && d <= endDate);
        if (inRange) {
            totalOrdersCount++;
            if (s.items && Array.isArray(s.items)) {
                s.items.forEach(i => {
                    const prod = allProducts.find(p => p.id === i.id || (p.name && i.name && p.name.trim().toLowerCase() === i.name.trim().toLowerCase()));
                    const cat = (prod && prod.category && prod.category.trim()) ? prod.category.trim() : (i.category && i.category.trim() ? i.category.trim() : 'General');
                    filteredItems.push({
                        name: i.name,
                        category: cat,
                        quantity: Number(i.quantity || 0),
                        price: Number(i.price || 0),
                        total: Number(i.price || 0) * Number(i.quantity || 0)
                    });
                    totalSalesAmount += Number(i.price || 0) * Number(i.quantity || 0);
                });
            }
        }
    });

    if (filteredItems.length === 0) {
        return showToast(`No sales or delivered orders found for period: ${label} to generate summary PDF.`, "warning");
    }

    const categoryGroup = {};
    let totalUnitsSold = 0;

    filteredItems.forEach(item => {
        totalUnitsSold += item.quantity;
        const catName = item.category || 'General';
        if (!categoryGroup[catName]) {
            categoryGroup[catName] = {
                totalUnits: 0,
                totalAmount: 0,
                products: {}
            };
        }
        categoryGroup[catName].totalUnits += item.quantity;
        categoryGroup[catName].totalAmount += item.total;

        if (!categoryGroup[catName].products[item.name]) {
            categoryGroup[catName].products[item.name] = {
                name: item.name,
                quantity: 0,
                price: item.price,
                total: 0
            };
        }
        categoryGroup[catName].products[item.name].quantity += item.quantity;
        categoryGroup[catName].products[item.name].total += item.total;
    });

    const bName = (typeof currentUserSettings !== 'undefined' && currentUserSettings.businessName) ? currentUserSettings.businessName : 'LazyPOS-ERP';
    const bAddr = (typeof currentUserSettings !== 'undefined' && currentUserSettings.businessAddress) ? currentUserSettings.businessAddress : '';
    const bPhone = (typeof currentUserSettings !== 'undefined' && currentUserSettings.businessPhone) ? currentUserSettings.businessPhone : '';

    const printWin = window.open('', '_blank');
    const nowStr = new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString();

    let catRowsHTML = '';
    Object.keys(categoryGroup).sort().forEach(catName => {
        const catData = categoryGroup[catName];
        catRowsHTML += `
            <tr style="background:#f2f4f8; font-weight:bold;">
                <td colspan="4" style="padding:10px; font-size:1.05rem; color:#2c3e50; border-top:2px solid #34495e;">
                    📦 Category: ${catName} — (Total Units: ${catData.totalUnits} | Total: ${formatCurrency(catData.totalAmount)})
                </td>
            </tr>
        `;

        Object.values(catData.products).forEach(p => {
            catRowsHTML += `
                <tr>
                    <td style="padding:8px 12px; border-bottom:1px solid #eee;">${p.name}</td>
                    <td style="padding:8px 12px; border-bottom:1px solid #eee; text-align:center;">${formatCurrency(p.price)}</td>
                    <td style="padding:8px 12px; border-bottom:1px solid #eee; text-align:center; font-weight:bold; color:#27ae60;">${p.quantity} ${p.unit || 'Pcs'}</td>
                    <td style="padding:8px 12px; border-bottom:1px solid #eee; text-align:right; font-weight:bold;">${formatCurrency(p.total)}</td>
                </tr>
            `;
        });
    });

    printWin.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Category & Dispatch Summary - LazyPOS-ERP</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, sans-serif; padding: 25px; color: #2c3e50; line-height: 1.5; }
                .header { text-align: center; border-bottom: 3px double #34495e; padding-bottom: 15px; margin-bottom: 20px; }
                .header h1 { margin: 0; font-size: 24px; color: #1a252f; }
                .header p { margin: 4px 0; color: #7f8c8d; font-size: 14px; }
                .summary-cards { display: flex; justify-content: space-around; background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 8px; padding: 15px; margin-bottom: 25px; }
                .card { text-align: center; }
                .card span { font-size: 12px; color: #6c757d; text-transform: uppercase; font-weight: bold; }
                .card h2 { margin: 5px 0 0 0; font-size: 20px; color: #2c3e50; }
                table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 14px; }
                th { background: #34495e; color: #ffffff; padding: 10px; text-align: left; }
                .footer { text-align: center; margin-top: 30px; border-top: 1px solid #ddd; padding-top: 15px; font-size: 13px; color: #7f8c8d; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>${bName}</h1>
                <p>${bAddr} ${bPhone ? '| Phone: ' + bPhone : ''}</p>
                <h3 style="margin-top:10px; color:#2980b9;">📋 Category & Dispatch Summary Ledger</h3>
                <p><strong>Selected Period:</strong> ${label} | <strong>Generated:</strong> ${nowStr}</p>
            </div>

            <div class="summary-cards">
                <div class="card">
                    <span>Total Orders Delivered/Completed</span>
                    <h2>${totalOrdersCount} Orders</h2>
                </div>
                <div class="card">
                    <span>Total Dispatch Units</span>
                    <h2 style="color:#27ae60;">${totalUnitsSold} Units</h2>
                </div>
                <div class="card">
                    <span>Total Revenue Collected</span>
                    <h2 style="color:#8e44ad;">${formatCurrency(totalSalesAmount)}</h2>
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Product Name</th>
                        <th style="text-align:center;">Unit Rate</th>
                        <th style="text-align:center;">Sold Quantity</th>
                        <th style="text-align:right;">Subtotal</th>
                    </tr>
                </thead>
                <tbody>
                    ${catRowsHTML}
                </tbody>
            </table>

            <div class="footer">
                <p style="margin:2px 0; font-weight:bold;">Software lazycarts</p>
                <p style="margin:2px 0;">WhatsApp: 03297183510</p>
            </div>

            <script>
                window.onload = function() { window.print(); }
            </script>
        </body>
        </html>
    `);
    printWin.document.close();
    printWin.focus();
    printWin.print();
}

// ===================================
// === 10. INVOICING PAGE LOGIC
// ===================================
function attachInvoicingListeners() { 
    if (invoiceProductSearch) invoiceProductSearch.addEventListener('keyup', debounce(renderInvoiceProducts, 300)); 
    if (invoiceProductGrid) invoiceProductGrid.addEventListener('click', handleInvoiceGridClick); 
    if (invoiceItemsList) {
        invoiceItemsList.addEventListener('click', handleInvoiceRemoveClick);
        invoiceItemsList.addEventListener('input', handleInvoiceQtyInput);
        invoiceItemsList.addEventListener('change', handleInvoiceQtyInput);
    }
    if (saveInvoiceBtn) saveInvoiceBtn.addEventListener('click', handleSaveInvoice); 
    if (printInvoiceBtn) printInvoiceBtn.addEventListener('click', handlePrintCreateInvoice); 
    if (printDailyCategoryLedgerBtn) printDailyCategoryLedgerBtn.addEventListener('click', printDailyCategorySummaryLedger);
    if (categorySummaryPresetSelect) categorySummaryPresetSelect.addEventListener('change', handleCategoryPresetChange);
    if (categorySummaryFilterBtn) categorySummaryFilterBtn.addEventListener('click', renderTodayCategorySummaryLedger);
}

function handleInvoiceQtyInput(e) {
    if (e.target.classList.contains('invoice-qty-input')) {
        const pId = e.target.getAttribute('data-id');
        const item = currentInvoiceItems.find(i => i.id === pId);
        if (!item) return;

        let val = parseInt(e.target.value);
        if (isNaN(val) || val < 1) {
            val = 1;
        }

        if (val > item.stock) {
            showToast(`Only ${item.stock} units available in stock.`, 'warning');
            val = item.stock;
            e.target.value = val;
        }

        item.quantity = val;
        updateInvoiceTotals();

        const priceSpan = e.target.parentElement.querySelector('.item-total-price');
        if (priceSpan) {
            priceSpan.textContent = formatCurrency(item.price * item.quantity);
        }
    }
}
function renderInvoiceProducts() { /* ... Same logic ... */ if (!invoiceProductGrid || !invoiceProductSearch) return; invoiceProductGrid.innerHTML = ''; const sT = invoiceProductSearch.value.toLowerCase(); const fP = allProducts.filter(p => (p.name.toLowerCase().includes(sT) || (p.category && p.category.toLowerCase().includes(sT))) && p.stock > 0); if (fP.length === 0) { invoiceProductGrid.innerHTML = '<p class="muted-text">No products available.</p>'; return; } fP.forEach(p => { const c = document.createElement('div'); c.className = 'product-card'; c.setAttribute('data-id', p.id); c.innerHTML = `<h4 class="product-card-name">${p.name}</h4><p class="product-card-stock">Stock: ${p.stock} ${p.unit||'Pcs'}</p><p class="product-card-price">${formatCurrency(p.sellPrice)}</p>`; invoiceProductGrid.appendChild(c); }); }
function handleInvoiceGridClick(e) { const card = e.target.closest('.product-card'); if (card && !card.classList.contains('disabled')) addProductToInvoice(card.getAttribute('data-id')); }
function addProductToInvoice(pId) { /* ... Same logic ... */ const p = allProducts.find(p => p.id === pId); if (!p || p.stock <= 0) return; const eI = currentInvoiceItems.find(i => i.id === pId); if (eI) { if (eI.quantity >= p.stock) return alert('No more stock.'); eI.quantity++; } else { currentInvoiceItems.push({ id: p.id, name: p.name, price: p.sellPrice, buyPrice: p.buyPrice, quantity: 1, unit: p.unit || 'Pcs', stock: p.stock }); } renderInvoicePreview(); }
function renderInvoicePreview() { 
    if (!invoiceItemsList) return; 
    invoiceItemsList.innerHTML = ''; 
    if (currentInvoiceItems.length === 0) { 
        invoiceItemsList.innerHTML = '<p style="text-align:center;color:var(--text-color-muted);">No items</p>'; 
        updateInvoiceTotals(); 
        return; 
    } 
    currentInvoiceItems.forEach(i => { 
        const el = document.createElement('div'); 
        el.className = 'cart-item'; 
        el.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:6px; padding:6px 0; border-bottom:1px dotted var(--border-color);';
        const isDecimalUnit = ['Kg', 'Ltr', 'Gm', 'Ml'].includes(i.unit);
        const stepVal = isDecimalUnit ? '0.01' : '1';
        el.innerHTML = `
            <div style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:0.9rem;">
                <strong>${i.name}</strong> <small style="color:var(--text-color-muted);">(${i.unit || 'Pcs'})</small>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
                <span style="font-size:0.8em; color:var(--text-color-muted);">Qty:</span>
                <input type="number" step="${stepVal}" class="invoice-qty-input" data-id="${i.id}" value="${i.quantity}" min="0.01" max="${i.stock}" style="width:65px; padding:4px 6px; text-align:center; border-radius:4px; border:1px solid var(--input-border); background:var(--input-bg); color:var(--text-color-primary); font-weight:bold;">
                <span class="item-total-price" style="font-weight:600; font-size:0.9rem; min-width:65px; text-align:right;">${formatCurrency(i.price * i.quantity)}</span>
                <button class="btn-invoice-remove" data-id="${i.id}" aria-label="Remove ${i.name}">&times;</button>
            </div>
        `; 
        invoiceItemsList.appendChild(el); 
    }); 
    updateInvoiceTotals(); 
}
function updateInvoiceTotals() { /* ... Same logic ... */ if (!invoiceSubtotalEl || !invoiceTotalEl) return; const sub = currentInvoiceItems.reduce((t, i) => t + (i.price * i.quantity), 0); const tot = sub; invoiceSubtotalEl.innerText = formatCurrency(sub); invoiceTotalEl.innerText = formatCurrency(tot); }
function handleInvoiceRemoveClick(e) { if (e.target.classList.contains('btn-invoice-remove')) { const pId = e.target.getAttribute('data-id'); currentInvoiceItems = currentInvoiceItems.filter(i => i.id !== pId); renderInvoicePreview(); } }
function handleSaveInvoice() {
    const custId = invoiceCustomerSelect?.value;
    const custName = invoiceCustomerSelect?.selectedOptions[0]?.textContent || 'N/A';
    if (!custId) return showToast('Please select a customer.', 'warning');
    if (currentInvoiceItems.length === 0) return showToast('Invoice items cart is empty.', 'warning');

    if (!currentUserId || !db) return;

    const batch = db.batch();
    let stockError = false;

    // Deduct stock for each item in invoice
    currentInvoiceItems.forEach(i => {
        const pAll = allProducts.find(p => p.id === i.id);
        if (!pAll || pAll.stock < i.quantity) {
            stockError = true;
            showToast(`Not enough stock for ${i.name}. Available: ${pAll ? pAll.stock : 0}`, 'warning');
        }
        const pRef = db.collection('users').doc(currentUserId).collection('products').doc(i.id);
        const newStock = (pAll ? pAll.stock : i.stock) - i.quantity;
        batch.update(pRef, { stock: newStock });
    });

    if (stockError) return;

    const sub = currentInvoiceItems.reduce((t, i) => t + (i.price * i.quantity), 0);
    const tot = sub;
    const invRef = db.collection('users').doc(currentUserId).collection('invoices').doc();

    batch.set(invRef, {
        customerId: custId,
        customerName: custName,
        items: currentInvoiceItems,
        subtotal: sub,
        tax: 0,
        total: tot,
        status: 'Completed',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    batch.commit().then(() => {
        showToast('Invoice Saved & Stock Deducted!', 'success');
        if (invoiceCustomerSelect) invoiceCustomerSelect.value = '';
        if (invoiceProductSearch) invoiceProductSearch.value = '';
        currentInvoiceItems = [];
        renderInvoicePreview();
        renderInvoiceProducts();
        updateDashboard();
    }).catch(err => {
        console.error("Error saving invoice:", err);
        showToast('Error saving invoice.', 'error');
    });
}
function handlePrintCreateInvoice() { /* ... Same logic ... */ const custId = invoiceCustomerSelect?.value; const custName = invoiceCustomerSelect?.selectedOptions[0]?.textContent || 'N/A'; if (!custId) return alert('Select customer.'); if (currentInvoiceItems.length === 0) return alert('Empty invoice.'); const sub = currentInvoiceItems.reduce((t, i) => t + (i.price * i.quantity), 0); const tot = sub; const tempInvData = { customerName: custName, items: currentInvoiceItems, subtotal: sub, tax: 0, total: tot, createdAt: { toDate: () => new Date() } }; printInvoice(tempInvData); }

// ===================================
// === 11. INVOICE HISTORY PAGE LOGIC
// ===================================
function attachInvoiceHistoryListeners() { if (invoiceHistoryBody) invoiceHistoryBody.addEventListener('click', handleInvoiceHistoryClick); }
function loadInvoiceHistory() { /* ... Same logic ... */ if (!currentUserId || !invoiceHistoryBody || !db) return; db.collection('users').doc(currentUserId).collection('invoices').orderBy('createdAt', 'desc').limit(50).onSnapshot((qS) => { invoiceHistoryBody.innerHTML = ''; if (qS.empty) { invoiceHistoryBody.innerHTML = '<tr><td colspan="6">No invoices.</td></tr>'; return; } qS.forEach((doc) => { const inv = doc.data(); const invId = doc.id; const r = document.createElement('tr'); r.innerHTML = `<td>${inv.createdAt?.toDate().toLocaleDateString() || 'N/A'}</td><td>${invId.substring(0, 8)}...</td><td>${inv.customerName}</td><td>${formatCurrency(inv.total)}</td><td>${inv.status}</td><td><button class="btn-view" data-id="${invId}"><i class="fas fa-eye"></i> View</button></td>`; invoiceHistoryBody.appendChild(r); }); }, console.error); }
function handleInvoiceHistoryClick(e) { if (e.target.closest('.btn-view')) { const invoiceId = e.target.closest('.btn-view').getAttribute('data-id'); if (!currentUserId || !db) return console.error("User/DB missing"); db.collection('users').doc(currentUserId).collection('invoices').doc(invoiceId).get().then((doc) => { if (doc.exists) { currentViewingInvoice = { id: doc.id, ...doc.data() }; if (typeof populateInvoiceModal === 'function') { populateInvoiceModal(currentViewingInvoice); if (invoiceViewModal) invoiceViewModal.style.display = 'flex'; } else { console.error("populateInvoiceModal undefined!"); } } else { console.error("Invoice not found!"); } }).catch(console.error); } }

// ===================================
// === 12. INVOICE VIEW MODAL LOGIC
// ===================================
function populateInvoiceModal(invoice) { /* ... Same logic ... */ if (!modalInvoiceId || !invoice || !invoice.createdAt) return console.error("Modal elements/data missing"); modalInvoiceId.textContent = invoice.id.substring(0, 8) + '...'; modalInvoiceDate.textContent = invoice.createdAt.toDate().toLocaleDateString(); modalInvoiceCustomer.textContent = invoice.customerName; modalInvoiceItems.innerHTML = ''; if (invoice.items && Array.isArray(invoice.items)) { invoice.items.forEach(i => { const el = document.createElement('div'); el.className = 'cart-item'; el.innerHTML = `<span>${i.name}(x${i.quantity})</span><span>${formatCurrency(i.price * i.quantity)}</span><span></span>`; modalInvoiceItems.appendChild(el); }); } else { modalInvoiceItems.innerHTML = '<p>No items.</p>'; } modalInvoiceSubtotal.textContent = formatCurrency(invoice.subtotal); modalInvoiceTotal.textContent = formatCurrency(invoice.total); }
// Close Modal Logic
if (modalCloseBtn_Invoice) modalCloseBtn_Invoice.addEventListener('click', () => { if (invoiceViewModal) invoiceViewModal.style.display = 'none'; currentViewingInvoice = null; });
if (invoiceViewModal) invoiceViewModal.addEventListener('click', (e) => { if (e.target === invoiceViewModal) { invoiceViewModal.style.display = 'none'; currentViewingInvoice = null; } });
if (modalPrintInvoiceBtn) modalPrintInvoiceBtn.addEventListener('click', () => { if (currentViewingInvoice) printInvoice(currentViewingInvoice); else alert("No invoice data."); });


// ===================================
// === 13. PRINT / PDF LOGIC
// ===================================
function printInvoice(invoiceData) { /* ... Same logic + Business Info ... */ let pH = `<html><head><title>Invoice ${invoiceData.id ? invoiceData.id.substring(0, 8) : 'New'}</title><style>body{font-family:sans-serif;margin:20px;font-size:10pt;}h2,h4{margin-bottom:5px;}.biz-info{text-align:center;margin-bottom:15px;font-size:9pt;}.details p,.items div{margin:5px 0;}.items{margin-top:20px;border-top:1px solid #eee;padding-top:10px;}.item-line{display:grid;grid-template-columns:1fr auto auto;gap:10px;padding:4px 0;border-bottom:1px dotted #eee;}.item-line span:nth-child(2){text-align:right;}.item-line span:last-child{text-align:right;min-width:70px;}.totals{margin-top:20px;border-top:1px solid #ccc;padding-top:10px;text-align:right;width:50%;margin-left:auto;}.totals p{margin:5px 0;}strong{font-weight:bold;}.receipt-footer{text-align:center;margin-top:30px;padding-top:12px;border-top:1px dashed #ccc;font-size:9pt;color:#333;}.receipt-footer p{margin:3px 0;}.wa-container{display:inline-flex;align-items:center;justify-content:center;gap:5px;margin-top:2px;}</style></head><body><div class="biz-info"><h4>${currentUserSettings.businessName || ''}</h4><p>${currentUserSettings.businessAddress || ''}</p><p>${currentUserSettings.businessPhone || ''}</p></div><h2>Invoice ${invoiceData.id ? invoiceData.id.substring(0, 8) : 'New'}</h2><div class="details"><p><strong>Date:</strong> ${invoiceData.createdAt ? invoiceData.createdAt.toDate().toLocaleDateString() : new Date().toLocaleDateString()}</p><p><strong>Customer:</strong> ${invoiceData.customerName || 'N/A'}</p></div><div class="items"><h4>Items:</h4>`; if (invoiceData.items && Array.isArray(invoiceData.items)) { invoiceData.items.forEach(i => { pH += `<div class="item-line"><span>${i.name}</span><span>x${i.quantity}</span><span>${formatCurrency(i.price * i.quantity)}</span></div>`; }); } pH += `</div><div class="totals"><p>Subtotal: ${formatCurrency(invoiceData.subtotal)}</p><p><strong>Total: ${formatCurrency(invoiceData.total)}</strong></p></div><div class="receipt-footer"><p style="font-weight:bold;">Software lazycarts</p><div class="wa-container"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="#25D366" viewBox="0 0 16 16" style="vertical-align:middle;display:inline-block;"><path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.067-.315-.099-.447.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.099-.832-.307-1.586-.98-.587-.525-.983-1.173-1.098-1.37-.114-.197-.012-.304.086-.402.088-.088.197-.232.296-.348.1-.116.133-.197.197-.329.066-.133.033-.248-.016-.348-.05-.099-.447-1.076-.612-1.47-.16-.386-.324-.334-.447-.34-.114-.006-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.675-.691 1.646 0 .971.706 1.909.805 2.04.099.133 1.39 2.122 3.367 2.975.47.203.837.324 1.124.416.473.15.903.129 1.243.078.379-.057 1.17-.478 1.336-.94.166-.462.166-.857.116-.94-.05-.083-.182-.133-.38-.232z"/></svg> <span>03297183510</span></div></div></body></html>`; const pW = window.open('', '_blank'); pW.document.write(pH); pW.document.close(); pW.focus(); pW.print(); }

// ===================================
// === 14. PURCHASE ORDERS LOGIC
// ===================================
function attachPOListeners() { if (showCreatePoBtn) showCreatePoBtn.addEventListener('click', handleShowCreatePO); if (poCreateModalCloseBtn) poCreateModalCloseBtn.addEventListener('click', () => { if (poCreateModal) poCreateModal.style.display = 'none'; }); if (poCreateModal) poCreateModal.addEventListener('click', (e) => { if (e.target === poCreateModal) poCreateModal.style.display = 'none'; }); if (poViewModalCloseBtn) poViewModalCloseBtn.addEventListener('click', () => { if (poViewModal) poViewModal.style.display = 'none'; currentViewingPO = null; }); if (poViewModal) poViewModal.addEventListener('click', (e) => { if (e.target === poViewModal) { poViewModal.style.display = 'none'; currentViewingPO = null; } }); if (poProductSearch) poProductSearch.addEventListener('keyup', debounce(renderPOProductGrid, 300)); if (poProductGrid) poProductGrid.addEventListener('click', handlePOProductGridClick); if (poItemsList) poItemsList.addEventListener('change', handlePOItemQtyChange); if (poItemsList) poItemsList.addEventListener('click', handlePOItemRemove); if (createPoForm) createPoForm.addEventListener('submit', handleSavePO); if (poTableBody) poTableBody.addEventListener('click', handlePOTableClick); if (receivePoItemsBtn) receivePoItemsBtn.addEventListener('click', handleReceivePOItems); }
function handleShowCreatePO() { /* ... Same logic ... */ if (poSupplierSelect) { poSupplierSelect.innerHTML = '<option value="">-- Select --</option>'; allContacts.forEach(c => { if (c.type === 'Supplier') { const opt = document.createElement('option'); opt.value = c.id; opt.textContent = c.name; poSupplierSelect.appendChild(opt); } }); } if (poDateInput) poDateInput.valueAsDate = new Date(); currentCreatingPO = { items: [] }; renderPOCreateItems(); renderPOProductGrid(); if (poCreateModal) poCreateModal.style.display = 'flex'; }
function renderPOProductGrid() { /* ... Same logic ... */ if (!poProductGrid || !poProductSearch) return; poProductGrid.innerHTML = ''; const sT = poProductSearch.value.toLowerCase(); poProductSearchResults = allProducts.filter(p => p.name.toLowerCase().includes(sT) || (p.category && p.category.toLowerCase().includes(sT))); if (poProductSearchResults.length === 0) { poProductGrid.innerHTML = '<p class="muted-text">No products.</p>'; return; } poProductSearchResults.forEach(p => { const iD = document.createElement('div'); iD.className = 'po-product-item'; iD.textContent = `${p.name} (Buy: ${formatCurrency(p.buyPrice)})`; iD.style.cursor = 'pointer'; iD.style.padding = '5px'; iD.style.borderBottom = '1px dotted var(--border-color)'; iD.setAttribute('data-id', p.id); poProductGrid.appendChild(iD); }); }
function handlePOProductGridClick(e) { /* ... Same logic ... */ if (e.target.closest('.po-product-item')) { const t = e.target.closest('.po-product-item'); const pId = t.getAttribute('data-id'); const p = allProducts.find(p => p.id === pId); if (!p) return; const eI = currentCreatingPO.items.find(i => i.id === pId); if (!eI) { currentCreatingPO.items.push({ id: p.id, name: p.name, buyPrice: p.buyPrice || 0, quantity: 1 }); renderPOCreateItems(); } else { alert(`${p.name} already added.`); } } }
function renderPOCreateItems() { /* ... Same logic ... */ if (!poItemsList) return; poItemsList.innerHTML = ''; if (currentCreatingPO.items.length === 0) { poItemsList.innerHTML = '<p class="muted-text">No items.</p>'; return; } currentCreatingPO.items.forEach((i, idx) => { const el = document.createElement('div'); el.className = 'po-item'; el.innerHTML = `<span>${i.name}</span><span>Qty:<input type="number" value="${i.quantity}" min="1" data-index="${idx}" class="po-item-qty"></span><span>@ ${formatCurrency(i.buyPrice)}</span><button class="btn-po-remove" data-index="${idx}">&times;</button>`; poItemsList.appendChild(el); }); }
function handlePOItemQtyChange(e) { /* ... Same logic ... */ if (e.target.classList.contains('po-item-qty')) { const idx = parseInt(e.target.getAttribute('data-index')); const nQ = parseInt(e.target.value); if (idx >= 0 && idx < currentCreatingPO.items.length && nQ > 0) { currentCreatingPO.items[idx].quantity = nQ; } else { e.target.value = currentCreatingPO.items[idx]?.quantity || 1; } } }
function handlePOItemRemove(e) { /* ... Same logic ... */ if (e.target.classList.contains('btn-po-remove')) { const idx = parseInt(e.target.getAttribute('data-index')); if (idx >= 0 && idx < currentCreatingPO.items.length) { currentCreatingPO.items.splice(idx, 1); renderPOCreateItems(); } } }
function handleSavePO(e) { /* ... Same logic ... */ e.preventDefault(); const sId = poSupplierSelect?.value; const sN = poSupplierSelect?.selectedOptions[0]?.textContent || 'N/A'; const oD = poDateInput?.value; if (!sId || !oD || currentCreatingPO.items.length === 0) return alert('Select supplier, date, add items.'); if (!currentUserId || !db) return; const iTS = currentCreatingPO.items.map(i => ({ ...i, received: 0 })); db.collection('users').doc(currentUserId).collection('purchase_orders').add({ supplierId: sId, supplierName: sN, orderDate: oD, items: iTS, status: 'Ordered', createdAt: firebase.firestore.FieldValue.serverTimestamp() }).then(() => { alert('PO Saved!'); if (poCreateModal) poCreateModal.style.display = 'none'; if (createPoForm) createPoForm.reset(); currentCreatingPO = { items: [] }; }).catch(console.error); }
function loadPurchaseOrders() { /* ... Same logic ... */ if (!currentUserId || !poTableBody || !db) return; db.collection('users').doc(currentUserId).collection('purchase_orders').orderBy('createdAt', 'desc').limit(50).onSnapshot((qS) => { poTableBody.innerHTML = ''; allPurchaseOrders = []; if (qS.empty) { poTableBody.innerHTML = '<tr><td colspan="6">No POs.</td></tr>'; return; } qS.forEach((doc) => { const po = doc.data(); const poId = doc.id; allPurchaseOrders.push({ id: poId, ...po }); const tI = po.items ? po.items.reduce((s, i) => s + (i.quantity || 0), 0) : 0; const r = document.createElement('tr'); r.innerHTML = `<td>${po.orderDate || po.createdAt?.toDate().toLocaleDateString() || 'N/A'}</td><td>${poId.substring(0, 8)}...</td><td>${po.supplierName || 'N/A'}</td><td>${tI}</td><td>${po.status || 'Ordered'}</td><td><button class="btn-view-po btn-view" data-id="${poId}"><i class="fas fa-eye"></i> View/Receive</button></td>`; poTableBody.appendChild(r); }); }, console.error); }
function handlePOTableClick(e) { /* ... Same logic ... */ if (e.target.closest('.btn-view-po')) { const poId = e.target.closest('.btn-view-po').getAttribute('data-id'); console.log("View PO:", poId); currentViewingPO = allPurchaseOrders.find(po => po.id === poId); if (currentViewingPO) { populatePOViewModal(currentViewingPO); if (poViewModal) poViewModal.style.display = 'flex'; } else { alert("Can't load PO."); } } }
function populatePOViewModal(poData) { /* ... Same logic ... */ if (!modalPoId || !poData || !poData.items) return; modalPoId.textContent = poData.id.substring(0, 8) + '...'; modalPoDate.textContent = poData.orderDate || poData.createdAt?.toDate().toLocaleDateString() || 'N/A'; modalPoSupplier.textContent = poData.supplierName || 'N/A'; modalPoStatus.textContent = poData.status || 'Ordered'; modalPoItemsBody.innerHTML = ''; poData.items.forEach((item, idx) => { const rem = item.quantity - (item.received || 0); const r = document.createElement('tr'); r.innerHTML = `<td>${item.name}</td><td>${item.quantity}</td><td>${item.received || 0}</td><td><input type="number" class="po-receive-qty" data-index="${idx}" value="0" min="0" max="${rem}" ${rem <= 0 ? 'disabled' : ''}></td>`; modalPoItemsBody.appendChild(r); }); }
function handleReceivePOItems() { /* ... Same logic ... */ if (!currentViewingPO || !currentUserId || !db) return alert('Error.'); const inputs = modalPoItemsBody.querySelectorAll('.po-receive-qty'); const itemsToUpdate = []; const poItemUpdates = [...currentViewingPO.items]; let totalReceivedNow = 0; let poStatus = currentViewingPO.status; try { inputs.forEach(input => { const idx = parseInt(input.getAttribute('data-index')); const recNow = parseInt(input.value) || 0; const item = poItemUpdates[idx]; if (recNow > 0 && item) { const rem = item.quantity - (item.received || 0); if (recNow > rem) { alert(`Cannot receive > ${rem} for ${item.name}.`); throw new Error("Invalid qty"); } totalReceivedNow += recNow; item.received = (item.received || 0) + recNow; itemsToUpdate.push({ pId: item.id, qtyAdd: recNow }); } }); } catch (err) { return; } if (totalReceivedNow === 0) return alert('Enter quantity.'); let fullyR = poItemUpdates.every(i => i.received >= i.quantity); if (fullyR) poStatus = 'Received'; else if (poItemUpdates.some(i => i.received > 0)) poStatus = 'Partially Received'; const b = db.batch(); itemsToUpdate.forEach(up => { const pR = db.collection('users').doc(currentUserId).collection('products').doc(up.pId); b.update(pR, { stock: firebase.firestore.FieldValue.increment(up.qtyAdd) }); }); const poRef = db.collection('users').doc(currentUserId).collection('purchase_orders').doc(currentViewingPO.id); b.update(poRef, { items: poItemUpdates, status: poStatus }); b.commit().then(() => { alert('Items received!'); if (poViewModal) poViewModal.style.display = 'none'; currentViewingPO = null; }).catch(console.error); }


// ===================================
// === STAFF MANAGEMENT & PERMISSIONS LOGIC
// ===================================
function attachStaffListeners() { 
    const form = document.getElementById('add-staff-form'); 
    if (form) form.addEventListener('submit', handleAddStaff); 
    if (staffTableBody) staffTableBody.addEventListener('click', handleStaffTableClick); 
}

function handleAddStaff(e) { 
    e.preventDefault(); 
    const sE = document.getElementById('staff-email')?.value.trim(); 
    const sP = document.getElementById('staff-password')?.value; 
    const sR = document.getElementById('staff-role')?.value; 
    
    // Collect selected page permissions
    const checkedBoxes = document.querySelectorAll('.staff-perm-cb:checked');
    const allowedPages = Array.from(checkedBoxes).map(cb => cb.value);

    if (!currentUserId || !db || !sE || !sP || !sR) return alert('Please fill in all fields.'); 
    if (sP.length < 6) return alert('Password must be at least 6 characters.');

    // Save staff member in Firestore under main user's document
    db.collection('users').doc(currentUserId).collection('staff').add({ 
        email: sE, 
        password: sP,
        role: sR, 
        allowedPages: allowedPages,
        createdAt: firebase.firestore.FieldValue.serverTimestamp() 
    }).then(() => { 
        alert(`Staff account created for ${sE}!`); 
        if (e.target.reset) e.target.reset(); 
    }).catch(error => {
        console.error("Error adding staff:", error);
        alert("Failed to add staff member.");
    }); 
}

function loadStaff() { 
    if (!currentUserId || !staffTableBody || !db) return; 
    db.collection('users').doc(currentUserId).collection('staff').orderBy('createdAt', 'desc').onSnapshot((qS) => { 
        staffTableBody.innerHTML = ''; 
        allStaff = []; 
        if (qS.empty) { 
            staffTableBody.innerHTML = '<tr><td colspan="4">No staff added yet.</td></tr>'; 
            return; 
        } 
        qS.forEach((doc) => { 
            const s = doc.data(); 
            const sId = doc.id; 
            allStaff.push({ id: sId, ...s }); 
            const permsText = s.allowedPages ? `${s.allowedPages.length} Pages Allowed` : 'All Pages';
            const r = document.createElement('tr'); 
            r.innerHTML = `<td>${s.email}</td><td>${s.role}</td><td><span style="font-size:0.85em; background:rgba(90,145,224,0.2); padding:3px 8px; border-radius:4px; color:#5a91e0;">${permsText}</span></td><td><button class="btn-delete-staff btn-delete" data-id="${sId}"><i class="fas fa-user-times"></i></button></td>`; 
            staffTableBody.appendChild(r); 
        }); 
    }, console.error); 
}

function handleStaffTableClick(e) { 
    if (e.target.closest('.btn-delete-staff')) { 
        const sId = e.target.closest('.btn-delete-staff').getAttribute('data-id'); 
        const sM = allStaff.find(s => s.id === sId); 
        if (sId && confirm(`Remove staff access for ${sM ? sM.email : ''}?`)) { 
            db.collection('users').doc(currentUserId).collection('staff').doc(sId).delete().then(() => showToast('Staff member deleted!', 'success')).catch((err) => { console.error(err); showToast('Error deleting staff.', 'error'); }); 
        } 
    }
}


// ===================================
// === 15. SALES RETURNS LOGIC
// ===================================
const addReturnForm = document.getElementById('add-return-form');
const returnCustomerSelect = document.getElementById('return-customer-select');
const returnProductSelect = document.getElementById('return-product-select');
const returnUnitPriceInput = document.getElementById('return-unit-price');
const returnQuantityInput = document.getElementById('return-quantity');
const returnRefundAmountInput = document.getElementById('return-refund-amount');
const returnReasonInput = document.getElementById('return-reason');
const returnSoldInfo = document.getElementById('return-sold-info');
const returnsTableBody = document.getElementById('returns-table-body');
const dashStatTotalReturns = document.getElementById('dash-stat-total-returns');
const dashReturnsPeriod = document.getElementById('dash-returns-period');

let allReturns = [];

function attachReturnsListeners() {
    if (addReturnForm) addReturnForm.addEventListener('submit', handleAddReturn);
    if (returnsTableBody) returnsTableBody.addEventListener('click', handleReturnsTableClick);
    if (returnCustomerSelect) returnCustomerSelect.addEventListener('change', updateReturnSoldInfo);
    if (returnProductSelect) returnProductSelect.addEventListener('change', updateReturnSoldInfo);
    if (returnUnitPriceInput) returnUnitPriceInput.addEventListener('input', calculateReturnTotal);
    if (returnQuantityInput) returnQuantityInput.addEventListener('input', calculateReturnTotal);
}

function populateReturnCustomerSelect() {
    if (!returnCustomerSelect) return;
    const currentVal = returnCustomerSelect.value;
    returnCustomerSelect.innerHTML = '<option value="">-- Select Customer / Shop --</option>';
    const customers = (typeof allContacts !== 'undefined' ? allContacts : []).filter(c => c.type === 'Customer');
    customers.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = `${c.name} ${c.phone ? '(' + c.phone + ')' : ''}`;
        if (c.id === currentVal) opt.selected = true;
        returnCustomerSelect.appendChild(opt);
    });
}

function populateReturnProductSelect() {
    populateReturnCustomerSelect();
    if (!returnProductSelect) return;
    returnProductSelect.innerHTML = '<option value="">-- Select Product --</option>';
    allProducts.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `${p.name} (Sell Rate: ${formatCurrency(p.sellPrice)})`;
        returnProductSelect.appendChild(opt);
    });
}

function updateReturnSoldInfo() {
    const pId = returnProductSelect?.value;
    const custOpt = returnCustomerSelect?.selectedOptions[0];
    const custNameRaw = custOpt ? custOpt.textContent.trim() : '';

    const p = allProducts.find(prod => prod.id === pId);
    if (p) {
        if (returnUnitPriceInput && (!returnUnitPriceInput.value || returnUnitPriceInput.value == 0)) {
            returnUnitPriceInput.value = p.sellPrice;
        }

        let soldQty = 0;
        if (custNameRaw && custNameRaw !== '-- Select Customer / Shop --') {
            const cleanCustName = custNameRaw.split('(')[0].trim().toLowerCase();
            const matchingSales = allSales.filter(s => s.customerName && s.customerName.toLowerCase().includes(cleanCustName));
            matchingSales.forEach(s => {
                (s.items || []).forEach(it => {
                    if (it.id === pId) soldQty += (Number(it.quantity) || 0);
                });
            });
        }

        if (returnSoldInfo) {
            returnSoldInfo.textContent = `Sold to Customer: ${soldQty} units | Current Stock: ${p.stock} units`;
        }
    } else {
        if (returnSoldInfo) returnSoldInfo.textContent = '';
    }

    calculateReturnTotal();
}

function calculateReturnTotal() {
    const uPrice = parseFloat(returnUnitPriceInput?.value) || 0;
    const qty = parseInt(returnQuantityInput?.value) || 1;
    if (returnRefundAmountInput) {
        returnRefundAmountInput.value = (uPrice * qty).toFixed(2);
    }
}

function handleAddReturn(e) {
    e.preventDefault();
    if (!currentUserId || !db) return;

    const custId = returnCustomerSelect?.value;
    const custOpt = returnCustomerSelect?.selectedOptions[0];
    const custName = custOpt && custOpt.value ? custOpt.textContent.trim() : 'Walk-in / N/A';

    const pId = returnProductSelect?.value;
    const unitPrice = parseFloat(returnUnitPriceInput?.value) || 0;
    const qty = parseInt(returnQuantityInput?.value) || 0;
    const refundVal = parseFloat(returnRefundAmountInput?.value) || (unitPrice * qty);
    const reason = returnReasonInput?.value.trim() || 'No reason provided';

    const p = allProducts.find(prod => prod.id === pId);
    if (!pId || !p || qty <= 0 || refundVal < 0) {
        return showToast("Please select a product and enter valid quantity/refund amount.", "warning");
    }

    const batch = db.batch();

    // 1. Add return record
    const returnRef = db.collection('users').doc(currentUserId).collection('returns').doc();
    batch.set(returnRef, {
        customerId: custId || '',
        customerName: custName,
        productId: pId,
        productName: p.name,
        unitPrice: unitPrice,
        quantity: qty,
        refundAmount: refundVal,
        reason: reason,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    // 2. Automatically Restock Inventory (Increment stock)
    const productRef = db.collection('users').doc(currentUserId).collection('products').doc(pId);
    batch.update(productRef, {
        stock: firebase.firestore.FieldValue.increment(qty)
    });

    batch.commit().then(() => {
        showToast(`Return processed! ${qty} units of ${p.name} returned from ${custName} & restocked.`, "success");
        if (addReturnForm) addReturnForm.reset();
        if (returnSoldInfo) returnSoldInfo.textContent = '';
        populateReturnProductSelect();
        updateDashboard();
    }).catch(error => {
        console.error("Error processing return:", error);
        showToast("Failed to process return.", "error");
    });
}

function loadReturns() {
    if (!currentUserId || !db || !returnsTableBody) return;

    db.collection('users').doc(currentUserId).collection('returns').orderBy('createdAt', 'desc').onSnapshot((snapshot) => {
        returnsTableBody.innerHTML = '';
        allReturns = [];

        if (snapshot.empty) {
            returnsTableBody.innerHTML = '<tr><td colspan="8">No returned items logged.</td></tr>';
            updateDashboard();
            return;
        }

        snapshot.forEach((doc) => {
            const ret = doc.data();
            const retId = doc.id;
            allReturns.push({ id: retId, ...ret });

            const dateStr = ret.createdAt ? ret.createdAt.toDate().toLocaleDateString() : 'N/A';
            const unitRate = ret.unitPrice || (ret.quantity > 0 ? (ret.refundAmount / ret.quantity) : 0);

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${dateStr}</td>
                <td><strong>${ret.customerName || 'Walk-in / N/A'}</strong></td>
                <td>${ret.productName}</td>
                <td>${ret.quantity}</td>
                <td>${formatCurrency(unitRate)}</td>
                <td style="color:var(--danger-color); font-weight:bold;">${formatCurrency(ret.refundAmount)}</td>
                <td>${ret.reason}</td>
                <td><button class="btn-delete-return btn-delete" data-id="${retId}" data-pid="${ret.productId}" data-qty="${ret.quantity}"><i class="fas fa-trash"></i></button></td>
            `;
            returnsTableBody.appendChild(tr);
        });

        updateDashboard();
    }, console.error);
}

function handleReturnsTableClick(e) {
    const btn = e.target.closest('.btn-delete-return') || e.target.closest('.btn-delete');
    if (btn) {
        const retId = btn.getAttribute('data-id');
        const pId = btn.getAttribute('data-pid');
        const qty = parseInt(btn.getAttribute('data-qty')) || 0;

        if (!retId || !currentUserId || !db) return;

        if (confirm("Delete this return record?")) {
            const batch = db.batch();
            const returnRef = db.collection('users').doc(currentUserId).collection('returns').doc(retId);
            batch.delete(returnRef);

            // Revert inventory stock ONLY if the product still exists in inventory
            const productExists = allProducts.some(p => p.id === pId);
            if (pId && pId !== 'undefined' && pId !== 'null' && qty > 0 && productExists) {
                const productRef = db.collection('users').doc(currentUserId).collection('products').doc(pId);
                batch.update(productRef, {
                    stock: firebase.firestore.FieldValue.increment(-qty)
                });
            }

            batch.commit()
                .then(() => {
                    showToast("Return record deleted!", "success");
                })
                .catch((err) => {
                    console.warn("Batch commit failed, attempting direct delete of return record:", err);
                    // Fallback: If product was deleted or batch failed, delete return record directly
                    returnRef.delete()
                        .then(() => showToast("Return record deleted!", "success"))
                        .catch((e) => {
                            console.error("Direct delete failed:", e);
                            showToast("Failed to delete return record.", "error");
                        });
                });
        }
    }
}


// ===================================
// === SETTINGS PAGE LOGIC
// ===================================
const resetAllDataBtn = document.getElementById('reset-all-data-btn');
const resetConfirmModal = document.getElementById('reset-confirm-modal');
const closeResetModalBtn = document.getElementById('close-reset-modal-btn');
const cancelResetModalBtn = document.getElementById('cancel-reset-modal-btn');
const executeResetModalBtn = document.getElementById('execute-reset-modal-btn');
const resetConfirmInput = document.getElementById('reset-confirm-input');

function attachSettingsListeners() {
    if (businessProfileForm) businessProfileForm.addEventListener('submit', handleSaveProfile);
    if (currencySettingForm) currencySettingForm.addEventListener('submit', handleSetCurrency);
    if (exportProductsBtn) exportProductsBtn.addEventListener('click', handleExportProducts);
    if (exportSalesBtn) exportSalesBtn.addEventListener('click', handleExportSales);
    if (exportExpensesBtn) exportExpensesBtn.addEventListener('click', handleExportExpenses);

    if (resetAllDataBtn) {
        resetAllDataBtn.addEventListener('click', openResetModal);
        resetAllDataBtn.addEventListener('touchend', function(e) {
            e.preventDefault();
            openResetModal();
        });
    }

    if (closeResetModalBtn) closeResetModalBtn.addEventListener('click', closeResetModal);
    if (cancelResetModalBtn) cancelResetModalBtn.addEventListener('click', closeResetModal);
    if (executeResetModalBtn) executeResetModalBtn.addEventListener('click', handleResetAllData);
}

function openResetModal() {
    if (resetConfirmInput) resetConfirmInput.value = '';
    if (resetConfirmModal) resetConfirmModal.style.display = 'flex';
}

function closeResetModal() {
    if (resetConfirmModal) resetConfirmModal.style.display = 'none';
}

function handleSaveProfile(e) { e.preventDefault(); if (!currentUserId || !db) return; const bN = settingBusinessName?.value; const bA = settingBusinessAddress?.value; const bP = settingBusinessPhone?.value; db.collection('users').doc(currentUserId).update({ businessName: bN, businessAddress: bA, businessPhone: bP }).then(() => showToast('Profile Updated!', 'success')).catch(console.error); }
function handleSetCurrency(e) { e.preventDefault(); if (!currentUserId || !db) return; const nC = settingCurrency?.value.trim(); if (!nC || nC.length > 5) return showToast('Enter symbol/code (max 5 chars).', 'warning'); db.collection('users').doc(currentUserId).update({ currency: nC }).then(() => showToast(`Currency set to ${nC}!`, 'success')).catch(console.error); }
function convertToCSV(arr, headers) { const hR = headers.join(',') + '\n'; const bR = arr.map(o => headers.map(h => { let v = o[h]; if (v == null) v = ''; v = String(v); if (v.includes(',') || v.includes('"') || v.includes('\n')) v = `"${v.replace(/"/g, '""')}"`; return v; }).join(',')).join('\n'); return hR + bR; }
function downloadCSV(csv, filename) { const b = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); const l = document.createElement("a"); if (l.download !== undefined) { const u = URL.createObjectURL(b); l.setAttribute("href", u); l.setAttribute("download", filename); l.style.visibility = 'hidden'; document.body.appendChild(l); l.click(); document.body.removeChild(l); URL.revokeObjectURL(u); } }
function handleExportProducts() { if (allProducts.length === 0) return showToast('No products to export.', 'warning'); const h = ['name', 'category', 'stock', 'buyPrice', 'sellPrice', 'supplier', 'reorderPoint']; const csv = convertToCSV(allProducts, h); downloadCSV(csv, 'products.csv'); }
function handleExportSales() { if (allSales.length === 0) return showToast('No sales to export.', 'warning'); const fS = []; allSales.forEach(s => { const sD = s.createdAt?.toDate ? s.createdAt.toDate().toLocaleDateString() : 'N/A'; if (s.items && Array.isArray(s.items)) { s.items.forEach(i => { fS.push({ date: sD, customer: s.customerName || 'N/A', product: i.name, qty: i.quantity, sell_price: i.price, total: i.price * i.quantity, buy_price: i.buyPrice || 0, cogs: (i.buyPrice || 0) * i.quantity }); }); } }); const h = ['date', 'customer', 'product', 'qty', 'sell_price', 'total', 'buy_price', 'cogs']; const csv = convertToCSV(fS, h); downloadCSV(csv, 'sales.csv'); }
function handleExportExpenses() { if (allExpenses.length === 0) return showToast('No expenses to export.', 'warning'); const h = ['date', 'title', 'category', 'amount']; const csv = convertToCSV(allExpenses, h); downloadCSV(csv, 'expenses.csv'); }

function handleResetAllData() {
    if (!currentUserId || !db) return showToast("Database connection not initialized.", "error");

    const inputVal = resetConfirmInput ? resetConfirmInput.value.trim() : '';
    if (inputVal !== 'RESET') {
        return showToast("Please type RESET (in capital letters) to confirm.", "warning");
    }

    closeResetModal();
    showToast("Wiping all business data from Firebase...", "warning");

    const collectionsToWipe = [
        'products',
        'sales',
        'expenses',
        'returns',
        'order_taker_orders',
        'invoices',
        'purchase_orders',
        'contacts',
        'staff'
    ];

    const deletePromises = collectionsToWipe.map(collName => {
        return db.collection('users').doc(currentUserId).collection(collName).get()
            .then(snapshot => {
                if (snapshot.empty) return Promise.resolve();
                const batch = db.batch();
                snapshot.forEach(doc => batch.delete(doc.ref));
                return batch.commit();
            });
    });

    Promise.all(deletePromises)
        .then(() => {
            showToast("Factory Reset Complete! All data wiped from Firebase.", "success");
            allProducts = [];
            allSales = [];
            allExpenses = [];
            allReturns = [];
            allOrderTakerOrders = [];
            allInvoices = [];
            allPurchaseOrders = [];
            allContacts = [];
            allStaff = [];

            updateDashboard();
            generateReport();

            setTimeout(() => {
                window.location.reload();
            }, 1200);
        })
        .catch(err => {
            console.error("Error resetting data:", err);
            showToast("Error resetting data collections.", "error");
        });
}

// ===================================
// === ATTACH ALL EVENT LISTENERS ON LOAD           
// ===================================
function attachEventListeners() {
    console.log("Attaching event listeners...");
    attachInventoryListeners();
    attachSalesListeners();
    attachExpensesListeners();
    attachReportsListeners();
    attachDashboardListeners();
    attachContactsListeners();
    attachInvoicingListeners();
    attachInvoiceHistoryListeners();
    attachPOListeners();
    attachStaffListeners();
    attachReturnsListeners();
    attachSettingsListeners();
    attachOrderTakerListeners();
    attachSupplyManListeners();
}

// ===================================
// === 14. ORDER TAKER PAGE LOGIC
// ===================================
let orderTakerCart = [];
let allOrderTakerOrders = [];

const orderTakerCustomerSelect = document.getElementById('order-taker-customer-select');
const orderTakerProductSearch = document.getElementById('order-taker-product-search');
const orderTakerProductGrid = document.getElementById('order-taker-product-grid');
const orderTakerItemsList = document.getElementById('order-taker-items-list');
const orderTakerTotalEl = document.getElementById('order-taker-total');
const saveOrderTakerDraftBtn = document.getElementById('save-order-taker-draft-btn');
const orderTakerLedgerBody = document.getElementById('order-taker-ledger-body');
const printDailyOrdersLedgerBtn = document.getElementById('print-daily-orders-ledger-btn');
const runDispatchOrdersBtn = document.getElementById('run-dispatch-orders-btn');

const addOrderTakerCustomItemBtn = document.getElementById('add-order-taker-custom-item-btn');
const orderTakerCustomerSearch = document.getElementById('order-taker-customer-search');

function attachOrderTakerListeners() {
    if (orderTakerCustomerSearch) {
        orderTakerCustomerSearch.addEventListener('keyup', filterOrderTakerCustomerSelect);
        orderTakerCustomerSearch.addEventListener('input', filterOrderTakerCustomerSelect);
    }
    if (orderTakerProductSearch) orderTakerProductSearch.addEventListener('keyup', debounce(renderOrderTakerProducts, 300));
    if (orderTakerProductGrid) orderTakerProductGrid.addEventListener('click', handleOrderTakerGridClick);
    if (orderTakerItemsList) {
        orderTakerItemsList.addEventListener('click', handleOrderTakerItemRemove);
        orderTakerItemsList.addEventListener('input', handleOrderTakerCartInput);
        orderTakerItemsList.addEventListener('change', handleOrderTakerCartInput);
    }
    if (saveOrderTakerDraftBtn) saveOrderTakerDraftBtn.addEventListener('click', handleSaveOrderTakerDraft);
    if (printDailyOrdersLedgerBtn) printDailyOrdersLedgerBtn.addEventListener('click', printOrderTakerDailyLedger);
    if (runDispatchOrdersBtn) runDispatchOrdersBtn.addEventListener('click', handleDispatchOrders);
    if (orderTakerLedgerBody) orderTakerLedgerBody.addEventListener('click', handleOrderTakerLedgerClick);
    if (addOrderTakerCustomItemBtn) addOrderTakerCustomItemBtn.addEventListener('click', handleAddCustomOrderTakerItem);
}

function filterOrderTakerCustomerSelect() {
    if (!orderTakerCustomerSelect || !orderTakerCustomerSearch) return;
    const query = orderTakerCustomerSearch.value.trim().toLowerCase();
    const options = orderTakerCustomerSelect.querySelectorAll('option');

    let visibleCount = 0;
    let firstMatchOpt = null;

    options.forEach(opt => {
        if (!opt.value) {
            opt.style.display = '';
            return;
        }
        const text = opt.textContent.toLowerCase();
        if (text.includes(query)) {
            opt.style.display = '';
            visibleCount++;
            if (!firstMatchOpt) firstMatchOpt = opt;
        } else {
            opt.style.display = 'none';
        }
    });

    if (query && visibleCount === 1 && firstMatchOpt) {
        orderTakerCustomerSelect.value = firstMatchOpt.value;
    }
}

function handleAddCustomOrderTakerItem() {
    const nameEl = document.getElementById('order-taker-custom-name');
    const qtyEl = document.getElementById('order-taker-custom-qty');
    const sellPriceEl = document.getElementById('order-taker-custom-sellprice');

    const name = nameEl ? nameEl.value.trim() : '';
    const qty = parseInt(qtyEl ? qtyEl.value : '1') || 1;
    const sellPrice = parseFloat(sellPriceEl ? sellPriceEl.value : '0') || 0;

    if (!name) return showToast("Please enter item name.", "warning");
    if (sellPrice <= 0) return showToast("Please enter selling price.", "warning");

    const customId = 'ext_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    const formattedName = name.includes('(External)') ? name : `${name} (External)`;

    orderTakerCart.push({
        id: customId,
        name: formattedName,
        sellPrice: sellPrice,
        buyPrice: 0, // Will be entered by Supply Man
        quantity: qty,
        stock: 9999, // External item no inventory limit
        isExternal: true
    });

    if (nameEl) nameEl.value = '';
    if (qtyEl) qtyEl.value = '1';
    if (sellPriceEl) sellPriceEl.value = '';

    renderOrderTakerCart();
    showToast(`Added external purchase item: ${name}`, "success");
}

function loadOrderTakerPage() {
    populateOrderTakerCustomerSelect();
    renderOrderTakerProducts();
    renderOrderTakerCart();
    loadOrderTakerLedger();
}

function populateOrderTakerCustomerSelect() {
    if (!orderTakerCustomerSelect) return;
    const currentVal = orderTakerCustomerSelect.value;
    orderTakerCustomerSelect.innerHTML = '<option value="">-- Select Shop / Customer --</option>';
    const customers = (typeof allContacts !== 'undefined' ? allContacts : []).filter(c => c.type === 'Customer');
    customers.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = `${c.name} ${c.phone ? '(' + c.phone + ')' : ''}`;
        if (c.id === currentVal) opt.selected = true;
        orderTakerCustomerSelect.appendChild(opt);
    });
    if (orderTakerCustomerSearch && orderTakerCustomerSearch.value) {
        filterOrderTakerCustomerSelect();
    }
}

function renderOrderTakerProducts() {
    if (!orderTakerProductGrid || !orderTakerProductSearch) return;
    orderTakerProductGrid.innerHTML = '';
    const sT = orderTakerProductSearch.value.toLowerCase();
    const fP = allProducts.filter(p => (p.name.toLowerCase().includes(sT) || (p.category && p.category.toLowerCase().includes(sT))) && (Number(p.stock) || 0) > 0);

    if (fP.length === 0) {
        orderTakerProductGrid.innerHTML = '<p class="muted-text">No products available.</p>';
        return;
    }

    fP.forEach(p => {
        const c = document.createElement('div');
        c.className = 'product-card';
        c.setAttribute('data-id', p.id);
        c.innerHTML = `<h4 class="product-card-name">${p.name}</h4><p class="product-card-stock">Stock: ${p.stock} ${p.unit||'Pcs'}</p><p class="product-card-price">${formatCurrency(p.sellPrice)}</p>`;
        orderTakerProductGrid.appendChild(c);
    });
}

function handleOrderTakerGridClick(e) {
    const card = e.target.closest('.product-card');
    if (card && !card.classList.contains('disabled')) {
        const pId = card.getAttribute('data-id');
        const p = allProducts.find(prod => prod.id === pId);
        if (!p || (Number(p.stock) || 0) <= 0) return showToast("Product is out of stock!", "warning");

        const existing = orderTakerCart.find(i => i.id === pId);
        if (existing) {
            if (existing.quantity >= p.stock) return showToast(`Only ${p.stock} units in stock.`, "warning");
            existing.quantity++;
        } else {
            orderTakerCart.push({
                id: p.id,
                name: p.name,
                sellPrice: Number(p.sellPrice) || 0,
                buyPrice: Number(p.buyPrice) || 0,
                quantity: 1,
                unit: p.unit || 'Pcs',
                stock: Number(p.stock) || 0
            });
        }
        renderOrderTakerCart();
    }
}

function renderOrderTakerCart() {
    if (!orderTakerItemsList) return;
    orderTakerItemsList.innerHTML = '';

    if (orderTakerCart.length === 0) {
        orderTakerItemsList.innerHTML = '<p style="text-align:center;color:var(--text-color-muted);">No items in order</p>';
        updateOrderTakerTotal();
        return;
    }

    orderTakerCart.forEach(i => {
        const el = document.createElement('div');
        el.className = 'cart-item';
        el.style.cssText = 'display:flex; flex-direction:column; gap:4px; padding:8px 0; border-bottom:1px dotted var(--border-color);';
        const isDecimalUnit = ['Kg', 'Ltr', 'Gm', 'Ml'].includes(i.unit);
        const stepVal = isDecimalUnit ? '0.01' : '1';
        const totalAmt = (i.sellPrice * i.quantity).toFixed(2);
        el.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong style="font-size:0.95rem;">${i.name}</strong> <small style="color:var(--primary-color); font-weight:bold;">(${i.unit || 'Pcs'})</small>
                <button class="btn-cart-remove btn-order-taker-remove" data-id="${i.id}" aria-label="Remove ${i.name}">&times;</button>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; font-size:0.8rem; flex-wrap:wrap;">
                <div style="display:flex; align-items:center; gap:2px;">
                    <label style="color:var(--text-color-muted);">Rate:</label>
                    <input type="number" step="0.01" class="order-price-input" data-id="${i.id}" value="${i.sellPrice}" style="width:65px; padding:3px 4px; text-align:center; border-radius:4px; border:1px solid var(--input-border); background:var(--input-bg); font-weight:bold;">
                </div>
                <div style="display:flex; align-items:center; gap:2px;">
                    <label style="color:var(--text-color-muted);">Qty:</label>
                    <input type="number" step="${stepVal}" min="0.01" max="${i.stock}" class="order-qty-input" data-id="${i.id}" value="${i.quantity}" style="width:60px; padding:3px 4px; text-align:center; border-radius:4px; border:1px solid var(--input-border); background:var(--input-bg); font-weight:bold;">
                </div>
                <div style="display:flex; align-items:center; gap:2px;">
                    <label style="color:var(--text-color-muted);">Total:</label>
                    <input type="number" step="0.01" class="order-amount-input" data-id="${i.id}" value="${totalAmt}" style="width:75px; padding:3px 4px; text-align:center; border-radius:4px; border:1px solid var(--input-border); background:var(--input-bg); color:var(--primary-color); font-weight:bold;">
                </div>
            </div>
        `;
        orderTakerItemsList.appendChild(el);
    });
}

function handleOrderTakerCartInput(e) {
    const target = e.target;
    const pId = target.getAttribute('data-id');
    if (!pId) return;
    const item = orderTakerCart.find(i => i.id === pId);
    if (!item) return;

    const parent = target.closest('.cart-item');
    const priceInput = parent?.querySelector('.order-price-input');
    const qtyInput = parent?.querySelector('.order-qty-input');
    const amountInput = parent?.querySelector('.order-amount-input');

    if (target.classList.contains('order-price-input')) {
        let newPrice = parseFloat(target.value);
        if (isNaN(newPrice) || newPrice < 0) newPrice = 0;
        item.sellPrice = newPrice;
        const totalAmt = item.sellPrice * item.quantity;
        if (amountInput) amountInput.value = totalAmt.toFixed(2);
        updateOrderTakerTotal();
    } else if (target.classList.contains('order-qty-input')) {
        let newQty = parseFloat(target.value);
        if (isNaN(newQty) || newQty <= 0) return;
        if (newQty > item.stock) {
            showToast(`Only ${item.stock} available in stock.`, 'warning');
            newQty = item.stock;
            target.value = newQty;
        }
        item.quantity = newQty;
        const totalAmt = item.sellPrice * item.quantity;
        if (amountInput) amountInput.value = totalAmt.toFixed(2);
        updateOrderTakerTotal();
    } else if (target.classList.contains('order-amount-input')) {
        let amt = parseFloat(target.value);
        if (isNaN(amt) || amt < 0) return;
        if (item.sellPrice > 0) {
            let newQty = amt / item.sellPrice;
            newQty = Math.round(newQty * 10000) / 10000;
            if (newQty > item.stock) {
                showToast(`Only ${item.stock} available in stock.`, 'warning');
                newQty = item.stock;
                amt = newQty * item.sellPrice;
                target.value = amt.toFixed(2);
            }
            item.quantity = newQty;
            if (qtyInput) qtyInput.value = newQty;
            updateOrderTakerTotal();
        }
    }
}

function updateOrderTakerTotal() {
    if (!orderTakerTotalEl) return;
    const tot = orderTakerCart.reduce((sum, i) => sum + (i.sellPrice * i.quantity), 0);
    orderTakerTotalEl.textContent = formatCurrency(tot);
}

function handleOrderTakerItemRemove(e) {
    if (e.target.classList.contains('btn-order-taker-remove')) {
        const pId = e.target.getAttribute('data-id');
        orderTakerCart = orderTakerCart.filter(i => i.id !== pId);
        renderOrderTakerCart();
    }
}

function handleSaveOrderTakerDraft(e) {
    e.preventDefault();
    if (!orderTakerCustomerSelect || !orderTakerCustomerSelect.value) {
        return showToast("Please select a Shop / Customer first.", "warning");
    }
    if (orderTakerCart.length === 0) {
        return showToast("Order cart is empty.", "warning");
    }
    if (!currentUserId || !db) return;

    const custId = orderTakerCustomerSelect.value;
    const custOpt = orderTakerCustomerSelect.selectedOptions[0];
    const custName = custOpt ? custOpt.textContent.trim() : 'N/A';
    const totalVal = orderTakerCart.reduce((sum, i) => sum + (i.sellPrice * i.quantity), 0);

    const orderData = {
        customerId: custId,
        customerName: custName,
        items: orderTakerCart,
        total: totalVal,
        status: 'Pending', // Pending Dispatch
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    db.collection('users').doc(currentUserId).collection('order_taker_orders').add(orderData)
        .then(() => {
            showToast(`Order for ${custName} saved as Draft!`, "success");
            orderTakerCart = [];
            renderOrderTakerCart();
            if (orderTakerCustomerSelect) orderTakerCustomerSelect.value = '';
            if (orderTakerCustomerSearch) {
                orderTakerCustomerSearch.value = '';
                filterOrderTakerCustomerSelect();
            }
            if (orderTakerProductSearch) orderTakerProductSearch.value = '';
            renderOrderTakerProducts();
            loadOrderTakerLedger();
        })
        .catch(err => {
            console.error("Error saving order draft:", err);
            showToast("Failed to save order draft.", "error");
        });
}

function loadOrderTakerLedger() {
    if (!currentUserId || !db || !orderTakerLedgerBody) return;

    db.collection('users').doc(currentUserId).collection('order_taker_orders').orderBy('createdAt', 'desc').limit(100)
        .onSnapshot((qS) => {
            orderTakerLedgerBody.innerHTML = '';
            allOrderTakerOrders = [];

            let totalLedgerUnits = 0;
            let totalLedgerAmount = 0;

            if (qS.empty) {
                orderTakerLedgerBody.innerHTML = '<tr><td colspan="6" class="muted-text">No field orders logged today.</td></tr>';
                const ledgerTotalUnitsEl = document.getElementById('ledger-total-units');
                const ledgerTotalAmountEl = document.getElementById('ledger-total-amount');
                if (ledgerTotalUnitsEl) ledgerTotalUnitsEl.textContent = '0';
                if (ledgerTotalAmountEl) ledgerTotalAmountEl.textContent = formatCurrency(0);
                return;
            }

            qS.forEach(doc => {
                const order = doc.data();
                const oId = doc.id;
                allOrderTakerOrders.push({ id: oId, ...order });

                const orderUnits = (order.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
                totalLedgerUnits += orderUnits;
                totalLedgerAmount += Number(order.total) || 0;

                const itemsSummary = (order.items || []).map(i => `${i.name} (x${i.quantity} @ ${formatCurrency(i.sellPrice)})`).join(', ');

                const statusBadge = order.status === 'Completed'
                    ? '<span style="color:#25D366; font-weight:bold;"><i class="fas fa-check-circle"></i> Dispatched</span>'
                    : '<span style="color:var(--warning-color); font-weight:bold;"><i class="fas fa-clock"></i> Pending Dispatch</span>';

                const orderDate = order.createdAt?.toDate ? order.createdAt.toDate() : (typeof parseDocDate === 'function' ? parseDocDate(order.createdAt) : null);
                const dateTimeStr = orderDate ? (orderDate.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + orderDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : 'N/A';

                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><strong>${dateTimeStr}</strong></td>
                    <td><strong>${order.customerName || 'N/A'}</strong></td>
                    <td style="max-width:250px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${itemsSummary}">${itemsSummary}</td>
                    <td><strong>${formatCurrency(order.total)}</strong></td>
                    <td>${statusBadge}</td>
                    <td style="white-space:nowrap;">
                        <button class="btn-primary btn-print-single-order" data-id="${oId}" style="background:#25D366; color:#fff; border:none; padding:6px 12px; margin-right:6px; font-size:0.85rem; font-weight:bold; border-radius:4px; cursor:pointer;" title="Print Shop Bill/Ledger"><i class="fas fa-print"></i> Print Bill</button>
                        <button class="btn-delete btn-delete-order" data-id="${oId}" title="Delete Order"><i class="fas fa-trash"></i></button>
                    </td>
                `;
                orderTakerLedgerBody.appendChild(row);
            });

            const ledgerTotalUnitsEl = document.getElementById('ledger-total-units');
            const ledgerTotalAmountEl = document.getElementById('ledger-total-amount');
            if (ledgerTotalUnitsEl) ledgerTotalUnitsEl.textContent = totalLedgerUnits;
            if (ledgerTotalAmountEl) ledgerTotalAmountEl.textContent = formatCurrency(totalLedgerAmount);
            renderTodayCategorySummaryLedger();
        }, err => console.error("Error loading order taker ledger:", err));
}

function handleOrderTakerLedgerClick(e) {
    const printBtn = e.target.closest('.btn-print-single-order');
    if (printBtn) {
        const oId = printBtn.getAttribute('data-id');
        if (oId) printSingleShopOrder(oId);
        return;
    }
    const delBtn = e.target.closest('.btn-delete-order');
    if (delBtn) {
        const oId = delBtn.getAttribute('data-id');
        if (oId && confirm("Delete this order record?")) {
            db.collection('users').doc(currentUserId).collection('order_taker_orders').doc(oId).delete()
                .then(() => showToast("Order deleted!", "success"))
                .catch(err => showToast("Error deleting order.", "error"));
        }
    }
}

function printSingleShopOrder(orderId) {
    if (!orderId || !currentUserId || !db) return showToast("Order ID not found.", "warning");

    let order = allOrderTakerOrders.find(o => o.id === orderId) || (typeof allSupplyOrders !== 'undefined' ? allSupplyOrders.find(o => o.id === orderId) : null);

    if (order) {
        renderAndPrintSingleShopOrderPDF(order);
    } else {
        showToast("Fetching shop order bill...", "info");
        db.collection('users').doc(currentUserId).collection('order_taker_orders').doc(orderId).get()
            .then(doc => {
                if (!doc.exists) return showToast("Order record not found.", "error");
                renderAndPrintSingleShopOrderPDF({ id: doc.id, ...doc.data() });
            })
            .catch(err => {
                console.error("Error fetching shop order:", err);
                showToast("Error loading order bill.", "error");
            });
    }
}

function renderAndPrintSingleShopOrderPDF(order) {
    const bName = (typeof currentUserSettings !== 'undefined' && currentUserSettings.businessName) ? currentUserSettings.businessName : 'LazyPOS-ERP Store';
    const bAddr = (typeof currentUserSettings !== 'undefined' && currentUserSettings.businessAddress) ? currentUserSettings.businessAddress : '';
    const bPhone = (typeof currentUserSettings !== 'undefined' && currentUserSettings.businessPhone) ? currentUserSettings.businessPhone : '';

    const orderDate = order.createdAt?.toDate ? order.createdAt.toDate() : (typeof parseDocDate === 'function' ? parseDocDate(order.createdAt) : new Date());
    const dateStr = orderDate.toLocaleDateString() + ' ' + orderDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const isCompleted = order.status === 'Completed' || order.status === 'Delivered';
    const statusText = isCompleted ? '✔️ Delivered & Dispatched' : '⏳ Pending Delivery (Order Sheet)';

    let itemsRowsHTML = '';
    let totalUnits = 0;
    let grandTotal = Number(order.total) || 0;

    (order.items || []).forEach((item, idx) => {
        const qty = Number(item.quantity) || 0;
        const rate = Number(item.sellPrice || item.price) || 0;
        const sub = rate * qty;
        totalUnits += qty;

        const isExt = item.isExternal || (item.id && item.id.startsWith('ext_')) || (item.name && item.name.includes('(External)'));
        const extBadge = isExt ? '<span style="color:#d35400; font-size:0.75rem; font-weight:bold;"> [Bahir se Khareeda]</span>' : '';

        itemsRowsHTML += `
            <tr>
                <td style="padding:10px; border-bottom:1px solid #eee; text-align:center;">${idx + 1}</td>
                <td style="padding:10px; border-bottom:1px solid #eee;"><strong>${item.name}</strong>${extBadge}</td>
                <td style="padding:10px; border-bottom:1px solid #eee; text-align:center; font-weight:bold; color:#27ae60;">${qty}</td>
                <td style="padding:10px; border-bottom:1px solid #eee; text-align:center;">${formatCurrency(rate)}</td>
                <td style="padding:10px; border-bottom:1px solid #eee; text-align:right; font-weight:bold;">${formatCurrency(sub)}</td>
            </tr>
        `;
    });

    const printWin = window.open('', '_blank');
    printWin.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Shop Order Bill - ${order.customerName || 'Shop'}</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, sans-serif; padding: 25px; color: #2c3e50; line-height: 1.5; }
                .header { text-align: center; border-bottom: 3px double #34495e; padding-bottom: 12px; margin-bottom: 20px; }
                .header h1 { margin: 0; font-size: 24px; color: #1a252f; }
                .header p { margin: 3px 0; color: #7f8c8d; font-size: 14px; }
                .meta-box { background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 8px; padding: 15px; margin-bottom: 20px; display: flex; justify-content: space-between; flex-wrap: wrap; }
                .meta-box div { margin-bottom: 5px; }
                .meta-box strong { color: #34495e; }
                table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px; }
                th { background: #34495e; color: #ffffff; padding: 10px; text-align: left; }
                .total-box { margin-top: 20px; text-align: right; font-size: 16px; border-top: 2px solid #34495e; padding-top: 10px; }
                .footer { text-align: center; margin-top: 35px; border-top: 1px solid #ddd; padding-top: 15px; font-size: 13px; color: #7f8c8d; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>${bName}</h1>
                <p>${bAddr} ${bPhone ? '| Phone: ' + bPhone : ''}</p>
                <h3 style="margin-top:10px; color:#2980b9;">📑 SHOP ORDER & DELIVERY BILL</h3>
            </div>

            <div class="meta-box">
                <div>
                    <p style="margin:2px 0;"><strong>Shop / Customer:</strong> ${order.customerName || 'Walk-in Customer'}</p>
                    <p style="margin:2px 0;"><strong>Order Date & Time:</strong> ${dateStr}</p>
                </div>
                <div>
                    <p style="margin:2px 0;"><strong>Order Ref ID:</strong> #${order.id.substring(0, 8)}</p>
                    <p style="margin:2px 0;"><strong>Status:</strong> <span style="font-weight:bold; color:${isCompleted ? '#27ae60' : '#d35400'};">${statusText}</span></p>
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th style="width:50px; text-align:center;">#</th>
                        <th>Product / Item Description</th>
                        <th style="text-align:center;">Quantity</th>
                        <th style="text-align:center;">Unit Rate</th>
                        <th style="text-align:right;">Subtotal</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsRowsHTML}
                </tbody>
            </table>

            <div class="total-box">
                <p style="margin:4px 0;"><strong>Total Items/Units:</strong> ${totalUnits} units</p>
                <p style="margin:4px 0; font-size: 20px; color:#27ae60;"><strong>Grand Net Total: ${formatCurrency(grandTotal)}</strong></p>
            </div>

            <div class="footer">
                <p style="margin:2px 0; font-weight:bold;">Software lazycarts</p>
                <p style="margin:2px 0;">WhatsApp: 03297183510</p>
            </div>

            <script>
                window.onload = function() { window.print(); }
            </script>
        </body>
        </html>
    `);
    printWin.document.close();
    printWin.focus();
    printWin.print();
}

function printOrderTakerDailyLedger() {
    if (allOrderTakerOrders.length === 0) {
        return showToast("No orders available in today's ledger to print.", "warning");
    }

    const now = new Date();
    const todayDateStr = now.toLocaleDateString();
    const todayTimeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    let totalLedgerAmount = 0;
    let totalLedgerUnits = 0;

    let pH = `
    <html>
    <head>
        <title>Daily Field Orders Ledger - ${todayDateStr} ${todayTimeStr}</title>
        <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 20px; font-size: 11pt; color: #333; }
            h2, h4 { text-align: center; margin: 4px 0; }
            .header-box { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { border: 1px solid #ddd; padding: 8px 10px; text-align: left; vertical-align: top; }
            th { background-color: #f4f4f4; font-weight: bold; }
            .totals { margin-top: 20px; text-align: right; font-size: 12pt; font-weight: bold; }
            .footer { text-align: center; margin-top: 30px; padding-top: 10px; border-top: 1px dashed #777; font-size: 9pt; color: #555; }
            .wa-container { display: inline-flex; align-items: center; justify-content: center; gap: 4px; margin-top: 2px; }
        </style>
    </head>
    <body>
        <div class="header-box">
            <h2>${currentUserSettings.businessName || 'LazyPOS-ERP Store'}</h2>
            <p>${currentUserSettings.businessAddress || ''} | ${currentUserSettings.businessPhone || ''}</p>
            <h4>DAILY FIELD ORDERS LEDGER</h4>
            <p style="font-weight:bold; color:#007bff; margin-top:4px;">Date: ${todayDateStr} | Time: ${todayTimeStr}</p>
        </div>
        <table>
            <thead>
                <tr>
                    <th>#</th>
                    <th>Date & Time</th>
                    <th>Shop / Customer Name</th>
                    <th>Ordered Items (Qty & Custom Price)</th>
                    <th>Order Total</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
    `;

    allOrderTakerOrders.forEach((o, index) => {
        totalLedgerAmount += Number(o.total) || 0;
        const orderUnits = (o.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
        totalLedgerUnits += orderUnits;

        const oDate = o.createdAt?.toDate ? o.createdAt.toDate() : (typeof parseDocDate === 'function' ? parseDocDate(o.createdAt) : null);
        const dateTimeTaken = oDate ? (oDate.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + oDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : 'N/A';
        const itemsStr = (o.items || []).map(i => `${i.name} (x${i.quantity} @ ${formatCurrency(i.sellPrice)})`).join('<br>');
        pH += `
            <tr>
                <td>${index + 1}</td>
                <td><strong>${dateTimeTaken}</strong></td>
                <td><strong>${o.customerName || 'N/A'}</strong></td>
                <td>${itemsStr}</td>
                <td><strong>${formatCurrency(o.total)}</strong></td>
                <td>${o.status || 'Pending'}</td>
            </tr>
        `;
    });

    pH += `
            </tbody>
        </table>
        <div class="totals">
            <p style="margin:4px 0;">Total Ordered Items: <span style="color:#007bff;">${totalLedgerUnits}</span> units</p>
            <p style="margin:4px 0;">Total Ledger Amount: <span style="color:#25D366;">${formatCurrency(totalLedgerAmount)}</span></p>
        </div>
        <div class="footer">
            <p style="font-weight:bold;">Software lazycarts</p>
            <div class="wa-container">
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="#25D366" viewBox="0 0 16 16" style="vertical-align:middle;display:inline-block;"><path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.067-.315-.099-.447.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.099-.832-.307-1.586-.98-.587-.525-.983-1.173-1.098-1.37-.114-.197-.012-.304.086-.402.088-.088.197-.232.296-.348.1-.116.133-.197.197-.329.066-.133.033-.248-.016-.348-.05-.099-.447-1.076-.612-1.47-.16-.386-.324-.334-.447-.34-.114-.006-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.675-.691 1.646 0 .971.706 1.909.805 2.04.099.133 1.39 2.122 3.367 2.975.47.203.837.324 1.124.416.473.15.903.129 1.243.078.379-.057 1.17-.478 1.336-.94.166-.462.166-.857.116-.94-.05-.083-.182-.133-.38-.232z"/></svg> <span>03297183510</span>
            </div>
        </div>
    </body>
    </html>
    `;

    const pW = window.open('', '_blank');
    pW.document.write(pH);
    pW.document.close();
    pW.focus();
    pW.print();
}

function handleDispatchOrders() {
    const pendingOrders = allOrderTakerOrders.filter(o => o.status !== 'Completed');

    if (pendingOrders.length === 0) {
        return showToast("No pending orders to dispatch!", "warning");
    }

    if (!confirm(`Run & Dispatch ${pendingOrders.length} pending shop order(s)?\nThis will deduct stock from inventory and record sales at custom prices.`)) {
        return;
    }

    if (!currentUserId || !db) return;

    const batch = db.batch();
    let stockShortage = false;

    // Check stock & prepare batch updates
    pendingOrders.forEach(order => {
        const items = order.items || [];
        items.forEach(item => {
            const p = allProducts.find(prod => prod.id === item.id);
            if (!p || (Number(p.stock) || 0) < item.quantity) {
                stockShortage = true;
                showToast(`Shortage for ${item.name}! Required: ${item.quantity}, Avail: ${p ? p.stock : 0}`, "error");
            } else {
                const productRef = db.collection('users').doc(currentUserId).collection('products').doc(item.id);
                const newStock = Number(p.stock) - item.quantity;
                batch.update(productRef, { stock: newStock });
            }
        });

        // Record Sale with custom prices specified by Order Taker
        const salesItems = (order.items || []).map(it => {
            const p = allProducts.find(prod => prod.id === it.id);
            return {
                id: it.id,
                name: it.name,
                price: Number(it.sellPrice) || 0, // Custom sell price
                buyPrice: Number(it.buyPrice) || (p ? Number(p.buyPrice) || 0 : 0),
                quantity: Number(it.quantity) || 1
            };
        });

        const saleRef = db.collection('users').doc(currentUserId).collection('sales').doc();
        batch.set(saleRef, {
            orderTakerOrderId: order.id,
            items: salesItems,
            subtotal: Number(order.total) || 0,
            tax: 0,
            total: Number(order.total) || 0,
            customerName: order.customerName || 'Shop Customer',
            customerPhone: '',
            type: 'Order Taker Dispatch',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        // Mark Order as Completed
        const orderRef = db.collection('users').doc(currentUserId).collection('order_taker_orders').doc(order.id);
        batch.update(orderRef, { status: 'Completed' });
    });

    if (stockShortage) {
        return showToast("Dispatch aborted due to stock shortage. Replenish stock or adjust orders.", "error");
    }

    batch.commit().then(() => {
        showToast(`Success! ${pendingOrders.length} orders dispatched & inventory updated.`, "success");
        loadOrderTakerLedger();
        updateDashboard();
    }).catch(err => {
        console.error("Error dispatching orders:", err);
        showToast("Failed to dispatch orders.", "error");
    });
}

// ===================================
// === 15. SUPPLY MAN PAGE LOGIC
// ===================================
const supplyManOrdersList = document.getElementById('supply-man-orders-list');
const printSupplyLedgerBtn = document.getElementById('print-supply-ledger-btn');
const supplyStatShops = document.getElementById('supply-stat-shops');
const supplyStatCash = document.getElementById('supply-stat-cash');
const supplyStatReturns = document.getElementById('supply-stat-returns');

let allSupplyOrders = [];

function attachSupplyManListeners() {
    if (supplyManOrdersList) {
        supplyManOrdersList.addEventListener('click', handleSupplyManClick);
        supplyManOrdersList.addEventListener('input', handleSupplyManInputChange);
    }
    if (printSupplyLedgerBtn) {
        printSupplyLedgerBtn.addEventListener('click', printSupplyDeliveryLedger);
    }
}

function loadSupplyManPage() {
    if (!currentUserId || !db || !supplyManOrdersList) return;

    db.collection('users').doc(currentUserId).collection('order_taker_orders').orderBy('createdAt', 'desc')
        .onSnapshot((qS) => {
            supplyManOrdersList.innerHTML = '';
            allSupplyOrders = [];

            if (qS.empty) {
                supplyManOrdersList.innerHTML = '<div style="text-align:center; padding:30px; color:var(--text-color-muted);"><i class="fas fa-check-circle" style="font-size:2.2rem; color:#25D366; margin-bottom:8px; display:block;"></i>No shop orders logged today.</div>';
                if (supplyStatShops) supplyStatShops.textContent = '0 / 0';
                if (supplyStatCash) supplyStatCash.textContent = formatCurrency(0);
                if (supplyStatReturns) supplyStatReturns.textContent = '0 units';
                return;
            }

            let completedShopsCount = 0;
            let totalCashCollected = 0;
            let totalSpotReturnsCount = 0;

            qS.forEach(doc => {
                const data = doc.data();
                const oId = doc.id;
                allSupplyOrders.push({ id: oId, ...data });

                const isCompleted = data.status === 'Completed';
                if (isCompleted) {
                    completedShopsCount++;
                    totalCashCollected += Number(data.total) || 0;
                }

                const dateStr = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A';

                const card = document.createElement('div');
                card.className = 'form-card supply-order-card';
                card.setAttribute('data-order-id', oId);
                card.style.cssText = `border-left: 4px solid ${isCompleted ? '#25D366' : 'var(--warning-color)'}; padding: 1.2rem; margin-bottom: 1rem; opacity: ${isCompleted ? '0.9' : '1'};`;

                let itemsRowsHtml = '';
                (data.items || []).forEach(item => {
                    const p = allProducts.find(prod => prod.id === item.id);
                    const stockAvail = p ? Number(p.stock) || 0 : 0;
                    const isExt = item.isExternal || (item.id && item.id.startsWith('ext_')) || (item.name && item.name.includes('(External)'));
                    const stockLabel = isExt
                        ? '<span style="color:#ffb74d; font-weight:bold; font-size:0.75rem;"><i class="fas fa-shopping-cart"></i> Bahir se Khareedna hai</span>'
                        : `<small style="color:var(--text-color-muted);">Stock Avail: ${stockAvail} units</small>`;

                    itemsRowsHtml += `
                        <tr data-item-id="${item.id}" data-item-name="${item.name}" data-item-buyprice="${item.buyPrice || (p ? p.buyPrice : 0)}" data-item-ordered="${item.quantity}" data-is-external="${isExt ? 'true' : 'false'}">
                            <td><strong>${item.name}</strong><br>${stockLabel}</td>
                            <td><span class="ordered-qty-label">${item.quantity}</span></td>
                            <td><input type="number" step="0.01" class="supply-buy-cost" value="${item.buyPrice || (p ? p.buyPrice : 0)}" ${isCompleted ? 'disabled' : ''} style="width:70px; text-align:center; padding:4px; border:${isExt ? '1px solid #ffb74d' : '1px solid var(--input-border)'}; font-weight:bold;" placeholder="Buy Cost"></td>
                            <td><input type="number" step="0.01" class="supply-sell-rate" value="${item.sellPrice || 0}" ${isCompleted ? 'disabled' : ''} style="width:75px; text-align:center; padding:4px;"></td>
                            <td><input type="number" min="0" max="${item.quantity}" class="supply-delivered-qty" value="${item.quantity}" ${isCompleted ? 'disabled' : ''} style="width:65px; text-align:center; padding:4px;"></td>
                            <td><input type="number" min="0" max="${item.quantity}" class="supply-return-qty" value="0" ${isCompleted ? 'disabled' : ''} style="width:65px; text-align:center; padding:4px;"></td>
                            <td><input type="number" step="0.01" class="supply-return-rate" value="${item.sellPrice || 0}" ${isCompleted ? 'disabled' : ''} style="width:75px; text-align:center; padding:4px;"></td>
                            <td><strong class="supply-item-total">${formatCurrency(item.sellPrice * item.quantity)}</strong></td>
                        </tr>
                    `;
                });

                const statusBadgeHtml = isCompleted
                    ? '<span style="background:rgba(37,211,102,0.15); color:#25D366; padding:4px 12px; border-radius:12px; font-weight:bold; font-size:0.9rem;"><i class="fas fa-check-circle"></i> ✔ Delivered & Dispatched</span>'
                    : '<span style="background:rgba(255,193,7,0.15); color:var(--warning-color); padding:4px 12px; border-radius:12px; font-weight:bold; font-size:0.9rem;"><i class="fas fa-clock"></i> ⏳ Pending Delivery</span>';

                const actionButtonHtml = isCompleted
                    ? '<button class="btn-secondary" disabled style="opacity:0.85; cursor:default; background:rgba(37,211,102,0.2); color:#25D366; border:1px solid #25D366; font-weight:bold; padding:10px 18px;"><i class="fas fa-check-double"></i> ✔ Delivered (Sales & Stock Updated)</button>'
                    : `<button class="btn-primary btn-fulfill-shop-order" data-id="${oId}" style="background:#25D366; color:#fff; border:none; padding:10px 18px; font-weight:bold; font-size:1rem;"><i class="fas fa-check"></i> ✔ Confirm Delivery & Update Sales</button>`;

                card.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; margin-bottom:12px; border-bottom:1px solid var(--border-color); padding-bottom:8px;">
                        <div>
                            <h3 style="margin:0; color:var(--text-color);"><i class="fas fa-store" style="color:var(--primary-color);"></i> ${data.customerName || 'Shop Customer'}</h3>
                            <small style="color:var(--text-color-muted);">Order Taken at ${dateStr}</small>
                        </div>
                        ${statusBadgeHtml}
                    </div>

                    <div class="table-wrapper" style="margin-bottom:12px;">
                        <table style="width:100%; font-size:0.9rem;">
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th>Ordered</th>
                                    <th>Buy Cost</th>
                                    <th>Deliver Rate</th>
                                    <th>Delivered Qty</th>
                                    <th>Spot Return Qty</th>
                                    <th>Return Rate</th>
                                    <th>Net Subtotal</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${itemsRowsHtml}
                            </tbody>
                        </table>
                    </div>

                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; border-top:1px dashed var(--border-color); padding-top:10px; gap:10px;">
                        <div>
                            <span>Net Delivery Total: <strong class="supply-order-net-total" style="font-size:1.2rem; color:#25D366;">${formatCurrency(data.total)}</strong></span>
                        </div>
                        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                            <button class="btn-primary btn-print-single-order" data-id="${oId}" style="background:#25D366; color:#fff; border:none; padding:10px 16px; font-weight:bold; font-size:0.95rem; border-radius:6px; cursor:pointer;" title="Print Shop Bill/Ledger"><i class="fas fa-print"></i> Print Bill</button>
                            ${actionButtonHtml}
                        </div>
                    </div>
                `;

                supplyManOrdersList.appendChild(card);
            });

            if (supplyStatShops) supplyStatShops.textContent = `${completedShopsCount} / ${allSupplyOrders.length}`;
            if (supplyStatCash) supplyStatCash.textContent = formatCurrency(totalCashCollected);
            if (supplyStatReturns) supplyStatReturns.textContent = `${totalSpotReturnsCount} units`;

        }, err => console.error("Error loading supply man page:", err));
}

function handleSupplyManInputChange(e) {
    const card = e.target.closest('.supply-order-card');
    if (!card) return;

    let netOrderTotal = 0;
    const rows = card.querySelectorAll('tbody tr');
    rows.forEach(tr => {
        const sellRate = parseFloat(tr.querySelector('.supply-sell-rate')?.value) || 0;
        const deliveredQty = parseInt(tr.querySelector('.supply-delivered-qty')?.value) || 0;
        const itemTotal = sellRate * deliveredQty;

        const totalSpan = tr.querySelector('.supply-item-total');
        if (totalSpan) totalSpan.textContent = formatCurrency(itemTotal);

        netOrderTotal += itemTotal;
    });

    const netTotalSpan = card.querySelector('.supply-order-net-total');
    if (netTotalSpan) netTotalSpan.textContent = formatCurrency(netOrderTotal);
}

function handleSupplyManClick(e) {
    const printBtn = e.target.closest('.btn-print-single-order');
    if (printBtn) {
        const oId = printBtn.getAttribute('data-id');
        if (oId) printSingleShopOrder(oId);
        return;
    }
    const fulfillBtn = e.target.closest('.btn-fulfill-shop-order');
    if (fulfillBtn) {
        const orderId = fulfillBtn.getAttribute('data-id');
        const card = fulfillBtn.closest('.supply-order-card');
        if (!orderId || !card || !currentUserId || !db) return;

        const rows = card.querySelectorAll('tbody tr');
        let stockShortage = false;
        let deliveredItems = [];
        let returnedItems = [];

        rows.forEach(tr => {
            const itemId = tr.getAttribute('data-item-id');
            const itemName = tr.getAttribute('data-item-name');
            const buyPrice = parseFloat(tr.getAttribute('data-item-buyprice')) || 0;
            const isExt = tr.getAttribute('data-is-external') === 'true' || (itemId && itemId.startsWith('ext_')) || (itemName && itemName.includes('(External)'));

            const buyCostInput = tr.querySelector('.supply-buy-cost');
            const finalBuyCost = buyCostInput ? (parseFloat(buyCostInput.value) || 0) : (buyPrice || (p ? Number(p.buyPrice) || 0 : 0));

            const sellRate = parseFloat(tr.querySelector('.supply-sell-rate')?.value) || 0;
            const deliveredQty = parseInt(tr.querySelector('.supply-delivered-qty')?.value) || 0;

            const returnQty = parseInt(tr.querySelector('.supply-return-qty')?.value) || 0;
            const returnRate = parseFloat(tr.querySelector('.supply-return-rate')?.value) || 0;

            const p = allProducts.find(prod => prod.id === itemId);
            const availStock = p ? (Number(p.stock) || 0) : 0;

            if (deliveredQty > 0) {
                if (!isExt && availStock < deliveredQty) {
                    stockShortage = true;
                    showToast(`Not enough stock for ${itemName}! Available: ${availStock}, Delivering: ${deliveredQty}`, "error");
                } else {
                    deliveredItems.push({
                        id: itemId,
                        name: itemName,
                        price: sellRate,
                        buyPrice: finalBuyCost,
                        quantity: deliveredQty,
                        isExternal: isExt
                    });
                }
            }

            if (returnQty > 0) {
                returnedItems.push({
                    productId: itemId,
                    productName: itemName,
                    quantity: returnQty,
                    unitPrice: returnRate,
                    refundAmount: returnRate * returnQty,
                    reason: 'Spot Return on Delivery'
                });
            }
        });

        if (stockShortage) return;

        if (deliveredItems.length === 0 && returnedItems.length === 0) {
            return showToast("Please specify at least 1 delivered item or return.", "warning");
        }

        const shopNameHeader = card.querySelector('h3')?.textContent?.replace('Shop Customer', '')?.trim() || 'Shop Customer';

        if (!confirm(`✔ Confirm Delivery & Update Sales for ${shopNameHeader}?`)) return;

        fulfillBtn.disabled = true;
        fulfillBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';

        const batch = db.batch();

        // 1. Deduct Stock ONLY for Internal Inventory Items
        deliveredItems.forEach(it => {
            if (!it.isExternal && !it.id.startsWith('ext_')) {
                const pRef = db.collection('users').doc(currentUserId).collection('products').doc(it.id);
                batch.update(pRef, {
                    stock: firebase.firestore.FieldValue.increment(-it.quantity)
                });
            }
        });

        // 2. Record Sales for Delivered Items
        if (deliveredItems.length > 0) {
            const totalDeliveredVal = deliveredItems.reduce((sum, i) => sum + (i.price * i.quantity), 0);
            const saleRef = db.collection('users').doc(currentUserId).collection('sales').doc();
            batch.set(saleRef, {
                orderTakerOrderId: orderId,
                items: deliveredItems,
                subtotal: totalDeliveredVal,
                tax: 0,
                total: totalDeliveredVal,
                customerName: shopNameHeader,
                customerPhone: '',
                type: 'Order Taker / Supply Man Dispatch',
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        }

        // 3. Record Returns for Spot Returned Items (if any)
        returnedItems.forEach(ret => {
            const retRef = db.collection('users').doc(currentUserId).collection('returns').doc();
            batch.set(retRef, {
                customerId: '',
                customerName: shopNameHeader,
                productId: ret.productId,
                productName: ret.productName,
                unitPrice: ret.unitPrice,
                quantity: ret.quantity,
                refundAmount: ret.refundAmount,
                reason: ret.reason,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        });

        // 4. Update Order Status in order_taker_orders
        const orderRef = db.collection('users').doc(currentUserId).collection('order_taker_orders').doc(orderId);
        batch.update(orderRef, {
            status: 'Completed',
            dispatchedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        batch.commit().then(() => {
            showToast(`✔ Delivery for ${shopNameHeader} confirmed! Sales & Stock updated.`, "success");
            loadOrderTakerLedger();
            loadSupplyManPage();
            updateDashboard();
        }).catch(err => {
            console.error("Error fulfilling supply order:", err);
            showToast("Failed to fulfill delivery.", "error");
            fulfillBtn.disabled = false;
            fulfillBtn.innerHTML = '<i class="fas fa-check"></i> ✔ Confirm Delivery & Update Sales';
        });
    }
}

function printSupplyDeliveryLedger() {
    if (allSupplyOrders.length === 0) {
        return showToast("No shop orders available to print.", "warning");
    }

    const now = new Date();
    const todayDateStr = now.toLocaleDateString();
    const todayTimeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    let totalCash = 0;
    let totalUnitsDelivered = 0;

    let pH = `
    <html>
    <head>
        <title>Daily Supply Delivery Ledger - ${todayDateStr} ${todayTimeStr}</title>
        <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 20px; font-size: 11pt; color: #333; }
            h2, h4 { text-align: center; margin: 4px 0; }
            .header-box { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { border: 1px solid #ddd; padding: 8px 10px; text-align: left; vertical-align: top; }
            th { background-color: #f4f4f4; font-weight: bold; }
            .totals { margin-top: 20px; text-align: right; font-size: 12pt; font-weight: bold; }
            .footer { text-align: center; margin-top: 30px; padding-top: 10px; border-top: 1px dashed #777; font-size: 9pt; color: #555; }
            .wa-container { display: inline-flex; align-items: center; justify-content: center; gap: 4px; margin-top: 2px; }
        </style>
    </head>
    <body>
        <div class="header-box">
            <h2>${currentUserSettings.businessName || 'LazyPOS-ERP Store'}</h2>
            <p>${currentUserSettings.businessAddress || ''} | ${currentUserSettings.businessPhone || ''}</p>
            <h4>DAILY SUPPLY DELIVERY & DISPATCH LEDGER</h4>
            <p style="font-weight:bold; color:#25D366; margin-top:4px;">Date: ${todayDateStr} | Time: ${todayTimeStr}</p>
        </div>
        <table>
            <thead>
                <tr>
                    <th>#</th>
                    <th>Time</th>
                    <th>Shop / Customer Name</th>
                    <th>Delivered Items (Qty & Rate)</th>
                    <th>Delivery Total</th>
                    <th>Delivery Status</th>
                </tr>
            </thead>
            <tbody>
    `;

    allSupplyOrders.forEach((o, index) => {
        const isComp = o.status === 'Completed';
        if (isComp) totalCash += Number(o.total) || 0;
        const timeTaken = o.createdAt?.toDate ? o.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A';
        const itemsStr = (o.items || []).map(i => {
            if (isComp) totalUnitsDelivered += Number(i.quantity) || 0;
            return `${i.name} (x${i.quantity} @ ${formatCurrency(i.sellPrice)})`;
        }).join('<br>');

        pH += `
            <tr>
                <td>${index + 1}</td>
                <td><strong>${timeTaken}</strong></td>
                <td><strong>${o.customerName || 'N/A'}</strong></td>
                <td>${itemsStr}</td>
                <td><strong>${formatCurrency(o.total)}</strong></td>
                <td><strong style="color:${isComp ? '#25D366' : '#f59e0b'}">${isComp ? '✔ Delivered' : '⏳ Pending'}</strong></td>
            </tr>
        `;
    });

    pH += `
            </tbody>
        </table>
        <div class="totals">
            <p style="margin:4px 0;">Total Units Delivered: <span style="color:#007bff;">${totalUnitsDelivered}</span> units</p>
            <p style="margin:4px 0;">Total Cash Collected: <span style="color:#25D366;">${formatCurrency(totalCash)}</span></p>
        </div>
        <div class="footer">
            <p style="font-weight:bold;">Software lazycarts</p>
            <div class="wa-container">
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="#25D366" viewBox="0 0 16 16" style="vertical-align:middle;display:inline-block;"><path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.067-.315-.099-.447.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.099-.832-.307-1.586-.98-.587-.525-.983-1.173-1.098-1.37-.114-.197-.012-.304.086-.402.088-.088.197-.232.296-.348.1-.116.133-.197.197-.329.066-.133.033-.248-.016-.348-.05-.099-.447-1.076-.612-1.47-.16-.386-.324-.334-.447-.34-.114-.006-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.675-.691 1.646 0 .971.706 1.909.805 2.04.099.133 1.39 2.122 3.367 2.975.47.203.837.324 1.124.416.473.15.903.129 1.243.078.379-.057 1.17-.478 1.336-.94.166-.462.166-.857.116-.94-.05-.083-.182-.133-.38-.232z"/></svg> <span>03297183510</span>
            </div>
        </div>
    </body>
    </html>
    `;

    const pW = window.open('', '_blank');
    pW.document.write(pH);
    pW.document.close();
    pW.focus();
    pW.print();
}

// ===================================
// === PRODUCT EDIT MODAL LOGIC
// ===================================

// --- Open Edit Modal and Fetch Data ---
function openEditProductModal(productId) {
    if (!currentUserId || !db || !productEditModal) return;

    console.log("Fetching product data for ID:", productId);
    db.collection('users').doc(currentUserId).collection('products').doc(productId).get()
        .then(doc => {
            if (doc.exists) {
                const productData = { id: doc.id, ...doc.data() };
                console.log("Product data fetched:", productData);
                populateEditForm(productData); // Fill the form
                productEditModal.style.display = 'flex'; // Show the modal
            } else {
                console.error("Product not found for editing!");
                alert("Error: Could not find product details.");
            }
        })
        .catch(error => {
            console.error("Error fetching product for edit:", error);
            alert("Error loading product data.");
        });
}

// --- Populate Edit Form Fields ---
function populateEditForm(product) {
    if (!editProductForm) return;
    editProductId.value = product.id; // Store ID in hidden field
    editProductName.value = product.name || '';
    editProductCategory.value = product.category || '';
    if (editProductUnit) editProductUnit.value = product.unit || 'Pcs';
    editProductStock.value = product.stock || 0;
    editProductReorderPoint.value = product.reorderPoint || 0;
    editProductBuyPrice.value = product.buyPrice || 0;
    editProductSellPrice.value = product.sellPrice || 0;
    editProductSupplier.value = product.supplier || '';
}

// --- Handle Save Changes (Update Product) ---
function handleUpdateProduct(e) {
    e.preventDefault(); // Prevent form submission
    const productId = editProductId.value;
    if (!productId || !currentUserId || !db) return alert("Error: Product ID missing or not logged in.");

    console.log("Saving changes for product:", productId);

    // Get updated data from form
    const updatedData = {
        name: editProductName.value,
        category: editProductCategory.value,
        unit: editProductUnit ? editProductUnit.value : 'Pcs',
        stock: parseFloat(editProductStock.value) || 0,
        reorderPoint: parseFloat(editProductReorderPoint.value) || 0,
        buyPrice: parseFloat(editProductBuyPrice.value) || 0,
        sellPrice: parseFloat(editProductSellPrice.value) || 0,
        supplier: editProductSupplier.value
    };
    console.log("Updated data:", updatedData);

    // Update document in Firestore
    db.collection('users').doc(currentUserId).collection('products').doc(productId).update(updatedData)
        .then(() => {
            console.log("Product updated successfully!");
            alert("Product details saved.");
            if (productEditModal) productEditModal.style.display = 'none'; // Close modal
        })
        .catch(error => {
            console.error("Error updating product:", error);
            alert("Error saving changes: " + error.message);
        });
}

// --- Attach Listener to Edit Form Submit ---
if (editProductForm) {
    editProductForm.addEventListener('submit', handleUpdateProduct);
}

// --- Attach Listener to Edit Modal Close Button ---
// Optional: Close modal on overlay click
if (productEditModal) {
    productEditModal.addEventListener('click', (e) => {
        if (e.target === productEditModal) {
            productEditModal.style.display = 'none';
        }
    });
}

// ===================================
// === DAILY SOFTWARE FEE (BILLINGS & PAYMENTS) LOGIC
// ===================================

function getTodayDateStr() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function loadDailySoftwareFees() {
    if (!currentUserId || !db) return;
    db.collection('users').doc(currentUserId).collection('daily_software_fees')
        .onSnapshot((snapshot) => {
            allDailySoftwareFees = [];
            snapshot.forEach(doc => {
                allDailySoftwareFees.push({ id: doc.id, ...doc.data() });
            });
            console.log("Daily Software Fees loaded:", allDailySoftwareFees);
            renderBillingsPage();
            updateDashboard();
        }, (error) => {
            console.error("Error loading daily software fees:", error);
        });
}

function renderBillingsPage() {
    const todayStr = getTodayDateStr();
    const billingTodaySalesEl = document.getElementById('billing-today-sales');
    const billingTodayFeeEl = document.getElementById('billing-today-fee');
    const billingTodayPaidEl = document.getElementById('billing-today-paid');
    const billingTodayPendingEl = document.getElementById('billing-today-pending');
    const billingTodayStatusBadge = document.getElementById('billing-today-status-badge');
    const billingTodayPayBtn = document.getElementById('billing-today-pay-btn');
    const billingsHistoryBody = document.getElementById('billings-history-body');

    // 1. Calculate Today's Sales from combined POS + Order Taker sales using Local Date
    const combinedSales = [...allSales];
    if (typeof allOrderTakerOrders !== 'undefined') {
        allOrderTakerOrders.forEach(oto => {
            if (oto.status === 'Completed') {
                const otoDateStr = getLocalDateStr(oto.createdAt);
                if (otoDateStr === todayStr && !allSales.some(s => s.orderTakerOrderId === oto.id)) {
                    combinedSales.push(oto);
                }
            }
        });
    }

    const todaySales = combinedSales.filter(s => {
        const sDateStr = getLocalDateStr(s.createdAt);
        return sDateStr === todayStr;
    }).reduce((sum, s) => sum + (Number(s.total) || 0), 0);

    const today1PercentFee = todaySales * 0.01;

    // Retrieve saved record for today from Firestore
    const todayRecord = (allDailySoftwareFees || []).find(f => f.id === todayStr || f.date === todayStr);
    const todayPaidAmount = todayRecord ? (Number(todayRecord.paidAmount) || (todayRecord.status === 'Paid' ? Number(todayRecord.feeAmount) || today1PercentFee : 0)) : 0;
    const todayPendingFee = Math.max(0, today1PercentFee - todayPaidAmount);

    if (billingTodaySalesEl) billingTodaySalesEl.textContent = formatCurrency(todaySales);
    if (billingTodayFeeEl) billingTodayFeeEl.textContent = formatCurrency(today1PercentFee);
    if (billingTodayPaidEl) billingTodayPaidEl.textContent = formatCurrency(todayPaidAmount);
    if (billingTodayPendingEl) billingTodayPendingEl.textContent = formatCurrency(todayPendingFee);

    if (billingTodayStatusBadge) {
        if (today1PercentFee > 0 && todayPendingFee <= 0) {
            billingTodayStatusBadge.innerHTML = `<span class="badge-paid"><i class="fas fa-check-circle"></i> Fully Paid</span>`;
        } else if (todayPaidAmount > 0) {
            billingTodayStatusBadge.innerHTML = `<span class="badge-partial"><i class="fas fa-adjust"></i> Partial Paid (${formatCurrency(todayPaidAmount)})</span>`;
        } else {
            billingTodayStatusBadge.innerHTML = `<span class="badge-pending"><i class="fas fa-clock"></i> Pending</span>`;
        }
    }

    if (billingTodayPayBtn) {
        if (todayPendingFee > 0) {
            billingTodayPayBtn.disabled = false;
            billingTodayPayBtn.className = 'btn-primary';
            billingTodayPayBtn.innerHTML = `<i class="fas fa-hand-holding-usd"></i> Pay Remaining Fee (${formatCurrency(todayPendingFee)})`;
            billingTodayPayBtn.onclick = () => paySoftwareFee(todayStr, todayPendingFee, todaySales, today1PercentFee);
        } else if (today1PercentFee > 0) {
            billingTodayPayBtn.disabled = true;
            billingTodayPayBtn.className = 'btn-secondary';
            billingTodayPayBtn.style.opacity = '0.7';
            billingTodayPayBtn.innerHTML = `<i class="fas fa-check-double"></i> All Paid (${formatCurrency(todayPaidAmount)})`;
            billingTodayPayBtn.onclick = null;
        } else {
            billingTodayPayBtn.disabled = true;
            billingTodayPayBtn.className = 'btn-secondary';
            billingTodayPayBtn.style.opacity = '0.7';
            billingTodayPayBtn.innerHTML = `<i class="fas fa-info-circle"></i> No Sales Today`;
            billingTodayPayBtn.onclick = null;
        }
    }

    // 2. Build Historical Ledger Map (Group all sales by local date)
    const salesByDate = {};
    combinedSales.forEach(s => {
        const dStr = getLocalDateStr(s.createdAt);
        salesByDate[dStr] = (salesByDate[dStr] || 0) + (Number(s.total) || 0);
    });

    // Merge with any dates stored in Firestore
    (allDailySoftwareFees || []).forEach(f => {
        const dStr = f.id || f.date;
        if (dStr && !(dStr in salesByDate)) {
            salesByDate[dStr] = Number(f.totalSales) || 0;
        }
    });

    const sortedDates = Object.keys(salesByDate).sort().reverse();

    if (!billingsHistoryBody) return;
    billingsHistoryBody.innerHTML = '';

    if (sortedDates.length === 0) {
        billingsHistoryBody.innerHTML = '<tr><td colspan="7" class="muted-text" style="text-align: center;">No billing records available yet.</td></tr>';
        return;
    }

    sortedDates.forEach(dStr => {
        const daySales = salesByDate[dStr] || 0;
        const dayFee = daySales * 0.01;
        const rec = (allDailySoftwareFees || []).find(f => f.id === dStr || f.date === dStr);
        const dayPaid = rec ? (Number(rec.paidAmount) || (rec.status === 'Paid' ? Number(rec.feeAmount) || dayFee : 0)) : 0;
        const dayPending = Math.max(0, dayFee - dayPaid);

        // Hide days with 0 sales and 0 paid fees
        if (daySales === 0 && dayPaid === 0) return;

        let stBadge = '';
        if (dayFee > 0 && dayPending <= 0) {
            stBadge = '<span class="badge-paid"><i class="fas fa-check-circle"></i> Fully Paid</span>';
        } else if (dayPaid > 0) {
            stBadge = `<span class="badge-partial"><i class="fas fa-adjust"></i> Partial Paid</span>`;
        } else {
            stBadge = '<span class="badge-pending"><i class="fas fa-clock"></i> Pending</span>';
        }

        let actionBtn = '';
        if (dayPending > 0) {
            actionBtn = `<button class="btn-mark-paid" onclick="paySoftwareFee('${dStr}', ${dayPending}, ${daySales}, ${dayFee})"><i class="fas fa-hand-holding-usd"></i> Pay (${formatCurrency(dayPending)})</button>`;
        } else if (dayFee > 0) {
            actionBtn = `<span class="muted-text" style="font-size:0.85rem;"><i class="fas fa-check"></i> Paid</span>`;
        } else {
            actionBtn = `<span class="muted-text" style="font-size:0.85rem;">-</span>`;
        }

        const row = document.createElement('tr');
        const formattedDate = new Date(dStr + 'T00:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

        row.innerHTML = `
            <td><strong>${formattedDate}</strong> <small class="muted-text">(${dStr})</small></td>
            <td><strong>${formatCurrency(daySales)}</strong></td>
            <td><strong style="color:var(--primary-color);">${formatCurrency(dayFee)}</strong></td>
            <td><strong style="color:var(--success-color);">${formatCurrency(dayPaid)}</strong></td>
            <td><strong style="color:${dayPending > 0 ? 'var(--danger-color)' : 'var(--success-color)'};">${formatCurrency(dayPending)}</strong></td>
            <td>${stBadge}</td>
            <td>${actionBtn}</td>
        `;
        billingsHistoryBody.appendChild(row);
    });
}

function paySoftwareFee(dateStr, amountToPay, totalSales, totalFee) {
    if (!currentUserId || !db) return alert("Please log in first.");
    const docRef = db.collection('users').doc(currentUserId).collection('daily_software_fees').doc(dateStr);
    
    // Fetch current paid amount
    const rec = (allDailySoftwareFees || []).find(f => f.id === dateStr || f.date === dateStr);
    const existingPaid = rec ? (Number(rec.paidAmount) || (rec.status === 'Paid' ? Number(rec.feeAmount) || totalFee : 0)) : 0;
    const newPaidAmount = existingPaid + amountToPay;
    const isFullyPaid = newPaidAmount >= totalFee;

    docRef.set({
        date: dateStr,
        totalSales: Number(totalSales) || 0,
        feeAmount: Number(totalFee) || 0,
        paidAmount: newPaidAmount,
        status: isFullyPaid ? 'Paid' : 'Partial',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true })
    .then(() => {
        if (typeof showToast === 'function') {
            showToast(`Paid ${formatCurrency(amountToPay)} for software fee!`, 'success');
        }
        renderBillingsPage();
        updateDashboard();
    })
    .catch((error) => {
        console.error("Error paying software fee:", error);
        alert("Could not process payment.");
    });
}

// ===================================
// === KHATA (CREDIT LEDGER) LOGIC
// ===================================

function loadKhataEntries() {
    if (!currentUserId || !db) return;
    db.collection('users').doc(currentUserId).collection('khata_entries')
        .orderBy('createdAt', 'desc')
        .onSnapshot((snapshot) => {
            allKhataEntries = [];
            snapshot.forEach(doc => {
                allKhataEntries.push({ id: doc.id, ...doc.data() });
            });
            console.log("Khata entries loaded:", allKhataEntries);
            populateKhataContactSelect();
            renderKhataPage();
            updateDashboard();
        }, (error) => {
            console.error("Error loading Khata entries:", error);
        });
}

function populateKhataContactSelect() {
    const contactSelect = document.getElementById('khata-contact-select');
    if (!contactSelect) return;
    contactSelect.innerHTML = '<option value="">-- Select Customer or Supplier --</option>';
    
    (allContacts || []).forEach(contact => {
        const opt = document.createElement('option');
        opt.value = contact.name;
        opt.dataset.contactId = contact.id || '';
        opt.dataset.contactType = contact.type || 'Customer';
        opt.textContent = `${contact.name} (${contact.type || 'Contact'} - ${contact.phone || 'No Phone'})`;
        contactSelect.appendChild(opt);
    });
}

function renderKhataPage() {
    populateKhataContactSelect();

    const statReceivable = document.getElementById('khata-stat-receivable');
    const statPayable = document.getElementById('khata-stat-payable');
    const statSettled = document.getElementById('khata-stat-settled');
    const khataTableBody = document.getElementById('khata-table-body');
    const searchInput = document.getElementById('khata-search-input');
    const filterQuery = searchInput ? searchInput.value.toLowerCase().trim() : '';

    let totalReceivable = 0;
    let totalPayable = 0;
    let totalSettled = 0;

    (allKhataEntries || []).forEach(entry => {
        const total = Number(entry.totalAmount) || 0;
        const paid = Number(entry.paidAmount) || 0;
        const remaining = Math.max(0, total - paid);
        totalSettled += paid;

        if (entry.type === 'given') {
            totalReceivable += remaining;
        } else if (entry.type === 'taken') {
            totalPayable += remaining;
        }
    });

    if (statReceivable) statReceivable.textContent = formatCurrency(totalReceivable);
    if (statPayable) statPayable.textContent = formatCurrency(totalPayable);
    if (statSettled) statSettled.textContent = formatCurrency(totalSettled);

    if (!khataTableBody) return;
    khataTableBody.innerHTML = '';

    const filteredEntries = (allKhataEntries || []).filter(e => {
        if (!filterQuery) return true;
        const name = (e.contactName || '').toLowerCase();
        const note = (e.notes || '').toLowerCase();
        const type = (e.type || '').toLowerCase();
        return name.includes(filterQuery) || note.includes(filterQuery) || type.includes(filterQuery);
    });

    if (filteredEntries.length === 0) {
        khataTableBody.innerHTML = '<tr><td colspan="8" class="muted-text" style="text-align: center;">No Khata entries found.</td></tr>';
        return;
    }

    filteredEntries.forEach(entry => {
        const total = Number(entry.totalAmount) || 0;
        const paid = Number(entry.paidAmount) || 0;
        const remaining = Math.max(0, total - paid);
        const dt = parseDocDate(entry.createdAt);
        const formattedDate = dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

        let statusBadge = '';
        if (remaining <= 0) {
            statusBadge = '<span class="badge-settled"><i class="fas fa-check-circle"></i> Settled</span>';
        } else if (paid > 0) {
            statusBadge = '<span class="badge-partial"><i class="fas fa-adjust"></i> Partial</span>';
        } else {
            statusBadge = '<span class="badge-pending"><i class="fas fa-clock"></i> Pending</span>';
        }

        const isGiven = entry.type === 'given';
        const typeLabel = isGiven 
            ? '<span style="color: var(--danger-color); font-weight: bold;"><i class="fas fa-arrow-up"></i> Udhaar Diya</span>' 
            : '<span style="color: #f59e0b; font-weight: bold;"><i class="fas fa-arrow-down"></i> Udhaar Kiya</span>';

        const quickActionBtn = remaining > 0 
            ? (isGiven 
                ? `<button class="btn-khata-pay" onclick="quickSettleKhataPayment('${entry.id}')"><i class="fas fa-hand-holding-usd"></i> Vasool Karein</button>`
                : `<button class="btn-khata-pay" onclick="quickSettleKhataPayment('${entry.id}')"><i class="fas fa-money-bill-wave"></i> Ada Karein</button>`)
            : `<button class="btn-secondary" style="padding: 4px 8px; font-size: 0.78rem;" disabled><i class="fas fa-check"></i> Complete</button>`;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${formattedDate}</strong></td>
            <td><strong>${entry.contactName || 'N/A'}</strong> ${entry.notes ? `<br><small class="muted-text">${entry.notes}</small>` : ''}</td>
            <td>${typeLabel}</td>
            <td>${formatCurrency(total)}</td>
            <td style="color: #25D366; font-weight: bold;">${formatCurrency(paid)}</td>
            <td style="color: ${remaining > 0 ? 'var(--danger-color)' : 'var(--text-color)'}; font-weight: bold;">${formatCurrency(remaining)}</td>
            <td>${statusBadge}</td>
            <td style="display: flex; gap: 4px; align-items: center;">
                ${quickActionBtn}
                <button class="btn-secondary" style="padding: 4px 8px; font-size: 0.8rem;" onclick="openKhataEditModal('${entry.id}')" title="Edit Entry"><i class="fas fa-edit"></i></button>
                <button class="btn-secondary" style="padding: 4px 8px; font-size: 0.8rem;" onclick="printKhataReceipt('${entry.id}')" title="Print Receipt"><i class="fas fa-print"></i></button>
                <button class="btn-danger" style="padding: 4px 8px; font-size: 0.8rem;" onclick="deleteKhataEntry('${entry.id}')" title="Delete Entry"><i class="fas fa-trash"></i></button>
            </td>
        `;
        khataTableBody.appendChild(row);
    });
}

function handleAddKhataEntry(e) {
    e.preventDefault();
    if (!currentUserId || !db) return alert("Please log in first.");

    const contactName = document.getElementById('khata-contact-select')?.value;
    const type = document.getElementById('khata-type-select')?.value;
    const totalAmount = parseFloat(document.getElementById('khata-total-amount')?.value) || 0;
    const paidAmount = parseFloat(document.getElementById('khata-paid-amount')?.value) || 0;
    const notes = document.getElementById('khata-notes')?.value || '';

    if (!contactName || totalAmount <= 0) {
        return alert("Please select a party and enter a valid credit amount.");
    }

    db.collection('users').doc(currentUserId).collection('khata_entries').add({
        contactName: contactName,
        type: type,
        totalAmount: totalAmount,
        paidAmount: Math.min(paidAmount, totalAmount),
        notes: notes,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        const form = document.getElementById('add-khata-form');
        if (form) form.reset();
        if (typeof showToast === 'function') showToast("Khata entry saved successfully!", "success");
    }).catch(err => {
        console.error("Error saving Khata entry:", err);
        alert("Could not save Khata entry: " + err.message);
    });
}

function quickSettleKhataPayment(entryId) {
    const entry = (allKhataEntries || []).find(e => e.id === entryId);
    if (!entry) return;

    const total = Number(entry.totalAmount) || 0;
    const currentPaid = Number(entry.paidAmount) || 0;
    const remaining = Math.max(0, total - currentPaid);

    const actionText = entry.type === 'given' ? "Kitni payment vasool hui?" : "Kitni payment ada ki?";
    const input = prompt(`${actionText}\nPending Balance: ${formatCurrency(remaining)}`, remaining);
    if (input === null) return; // Cancelled

    const paymentAmount = parseFloat(input);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
        return alert("Invalid amount entered.");
    }

    const newPaidAmount = Math.min(total, currentPaid + paymentAmount);

    db.collection('users').doc(currentUserId).collection('khata_entries').doc(entryId).update({
        paidAmount: newPaidAmount,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        if (typeof showToast === 'function') showToast("Payment recorded successfully!", "success");
    }).catch(err => {
        console.error("Error recording payment:", err);
        alert("Error updating payment.");
    });
}

function openKhataEditModal(entryId) {
    const entry = (allKhataEntries || []).find(e => e.id === entryId);
    if (!entry) return;

    const editModal = document.getElementById('khata-edit-modal');
    document.getElementById('edit-khata-id').value = entry.id;
    document.getElementById('edit-khata-contact-name').value = entry.contactName || '';
    document.getElementById('edit-khata-total-amount').value = Number(entry.totalAmount) || 0;
    document.getElementById('edit-khata-paid-amount').value = Number(entry.paidAmount) || 0;
    document.getElementById('edit-khata-notes').value = entry.notes || '';

    if (editModal) editModal.style.display = 'flex';
}

function handleSaveEditedKhata(e) {
    e.preventDefault();
    if (!currentUserId || !db) return;

    const entryId = document.getElementById('edit-khata-id')?.value;
    const totalAmount = parseFloat(document.getElementById('edit-khata-total-amount')?.value) || 0;
    const paidAmount = parseFloat(document.getElementById('edit-khata-paid-amount')?.value) || 0;
    const notes = document.getElementById('edit-khata-notes')?.value || '';

    if (!entryId || totalAmount <= 0) return alert("Invalid details.");

    db.collection('users').doc(currentUserId).collection('khata_entries').doc(entryId).update({
        totalAmount: totalAmount,
        paidAmount: Math.min(paidAmount, totalAmount),
        notes: notes,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        const editModal = document.getElementById('khata-edit-modal');
        if (editModal) editModal.style.display = 'none';
        if (typeof showToast === 'function') showToast("Khata updated successfully!", "success");
    }).catch(err => {
        console.error("Error editing Khata:", err);
        alert("Could not update Khata entry.");
    });
}

function deleteKhataEntry(entryId) {
    if (!confirm("Are you sure you want to delete this Khata entry?")) return;
    if (!currentUserId || !db) return;

    db.collection('users').doc(currentUserId).collection('khata_entries').doc(entryId).delete()
        .then(() => {
            if (typeof showToast === 'function') showToast("Khata entry deleted.", "info");
        }).catch(err => {
            console.error("Error deleting Khata entry:", err);
            alert("Could not delete entry.");
        });
}

function printKhataReceipt(entryId) {
    const entry = (allKhataEntries || []).find(e => e.id === entryId);
    if (!entry) return alert("Receipt data not found.");

    const receiptModal = document.getElementById('khata-receipt-modal');
    const receiptContent = document.getElementById('khata-receipt-content');
    if (!receiptModal || !receiptContent) return;

    const businessName = (currentUserSettings && currentUserSettings.businessName) || 'LazyPOS-ERP Store';
    const businessPhone = (currentUserSettings && currentUserSettings.businessPhone) || '';
    const dt = parseDocDate(entry.createdAt);
    const dateStr = dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

    const total = Number(entry.totalAmount) || 0;
    const paid = Number(entry.paidAmount) || 0;
    const remaining = Math.max(0, total - paid);
    const typeLabel = entry.type === 'given' ? 'Udhaar Diya (Credit Given)' : 'Udhaar Kiya (Credit Taken)';

    receiptContent.innerHTML = `
        <div style="text-align: center; border-bottom: 1px dashed #000; padding-bottom: 10px; margin-bottom: 10px;">
            <h2 style="margin: 0; font-size: 1.3rem;">${businessName}</h2>
            ${businessPhone ? `<p style="margin: 2px 0;">Ph: ${businessPhone}</p>` : ''}
            <h3 style="margin: 5px 0 0 0; text-transform: uppercase; font-size: 1rem;">KHATA PAYMENT RECEIPT</h3>
        </div>
        <p style="margin: 4px 0;"><strong>Date:</strong> ${dateStr}</p>
        <p style="margin: 4px 0;"><strong>Party Name:</strong> ${entry.contactName}</p>
        <p style="margin: 4px 0;"><strong>Type:</strong> ${typeLabel}</p>
        ${entry.notes ? `<p style="margin: 4px 0;"><strong>Details:</strong> ${entry.notes}</p>` : ''}
        <hr style="border: none; border-top: 1px dashed #000; margin: 10px 0;">
        <table style="width: 100%; border-collapse: collapse;">
            <tr><td>Total Credit:</td><td style="text-align: right; font-weight: bold;">${formatCurrency(total)}</td></tr>
            <tr><td>Amount Settled/Paid:</td><td style="text-align: right; font-weight: bold; color: green;">${formatCurrency(paid)}</td></tr>
            <tr style="border-top: 1px dashed #000;"><td><strong>Pending Remaining:</strong></td><td style="text-align: right; font-weight: bold; color: red;">${formatCurrency(remaining)}</td></tr>
        </table>
        <hr style="border: none; border-top: 1px dashed #000; margin: 15px 0 10px 0;">
        <div style="display: flex; justify-content: space-between; margin-top: 30px; font-size: 0.8rem;">
            <span>Customer Sign: ____________</span>
            <span>Auth Sign: ____________</span>
        </div>
        <div style="text-align: center; margin-top: 15px; font-size: 0.75rem; color: #555;">
            <p style="margin: 2px 0;">Software lazycarts (03297183510)</p>
            <p style="margin: 2px 0;">Thank you for your business!</p>
        </div>
    `;

    receiptModal.style.display = 'flex';
}

// Event Listeners for Khata Page Forms & Buttons
document.addEventListener('DOMContentLoaded', () => {
    const addForm = document.getElementById('add-khata-form');
    if (addForm) addForm.addEventListener('submit', handleAddKhataEntry);

    const editForm = document.getElementById('edit-khata-form');
    if (editForm) editForm.addEventListener('submit', handleSaveEditedKhata);

    const searchInput = document.getElementById('khata-search-input');
    if (searchInput) searchInput.addEventListener('input', renderKhataPage);

    const closeEditBtn = document.getElementById('close-khata-edit-modal-btn');
    if (closeEditBtn) closeEditBtn.addEventListener('click', () => {
        const modal = document.getElementById('khata-edit-modal');
        if (modal) modal.style.display = 'none';
    });

    const closeReceiptBtn = document.getElementById('close-khata-receipt-modal-btn');
    if (closeReceiptBtn) closeReceiptBtn.addEventListener('click', () => {
        const modal = document.getElementById('khata-receipt-modal');
        if (modal) modal.style.display = 'none';
    });

    const printReceiptBtn = document.getElementById('print-khata-receipt-btn');
    if (printReceiptBtn) printReceiptBtn.addEventListener('click', () => {
        const printContent = document.getElementById('khata-receipt-content')?.innerHTML;
        if (!printContent) return;
        const win = window.open('', '', 'width=600,height=700');
        win.document.write('<html><head><title>Print Receipt</title></head><body style="font-family:monospace; padding:20px;">' + printContent + '</body></html>');
        win.document.close();
        win.focus();
        win.print();
        win.close();
    });
});