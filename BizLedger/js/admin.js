// js/admin.js (Admin Panel Logic - Master 1% Fee Monitor + Account Block/Unblock System)

console.log("Admin JS Loaded");

// === DOM Elements ===
const adminLoginContainer = document.getElementById('admin-login-container');
const adminPanelContainer = document.getElementById('admin-panel-container');
const adminLoginForm = document.getElementById('admin-login-form');
const adminLogoutBtn = document.getElementById('admin-logout-btn');
const createClientForm = document.getElementById('create-client-form');
const clientEmailInput = document.getElementById('client-email');
const clientPasswordInput = document.getElementById('client-password');
const clientPlanSelect = document.getElementById('client-plan');
const clientCurrencyInput = document.getElementById('client-currency');
const createClientMessage = document.getElementById('create-client-message');
const clientsTableBody = document.getElementById('clients-table-body');

const ADMIN_EMAIL = "lazycarts@gmail.com";
const ADMIN_PASSWORD = "HSlazy786";
let loggedInAdmin = null;

// === Firebase Functions Initializer ===
let functions;
try {
    if (typeof firebase !== 'undefined' && typeof firebase.functions === 'function') {
        functions = firebase.functions();
        console.log("Firebase Functions initialized.");
    } else {
        throw new Error("Firebase SDK or Functions module not loaded.");
    }
} catch (e) {
    console.error("Firebase Functions SDK initialization error!", e);
    if (createClientForm) createClientForm.querySelector('button[type="submit"]').disabled = true;
    showMessage("Critical Error: Cannot connect to Admin backend services.", true);
}

function grantAdminAccess(userObj) {
    console.log("Admin logged in successfully!");
    loggedInAdmin = userObj || { email: ADMIN_EMAIL, uid: 'admin_master' };
    if (adminPanelContainer) adminPanelContainer.style.display = 'block';
    if (adminLoginContainer) adminLoginContainer.style.display = 'none';
    loadClientList();
}

// === Auth State Observer (For Admin Only) ===
if (typeof auth !== 'undefined') {
    auth.onAuthStateChanged((user) => {
        if (user && user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
            grantAdminAccess(user);
        } else if (user) {
            console.log("Non-admin user denied access:", user.email);
            auth.signOut();
            loggedInAdmin = null;
            if (adminPanelContainer) adminPanelContainer.style.display = 'none';
            if (adminLoginContainer) adminLoginContainer.style.display = 'block';
        }
    });
} else {
     console.error("Firebase Auth SDK not available!");
     alert("Error initializing authentication. Please refresh.");
}

// === Admin Login Form ===
if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailInput = document.getElementById('admin-login-email');
        const passwordInput = document.getElementById('admin-login-password');
        if (!emailInput || !passwordInput) return;

        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;

        if (email !== ADMIN_EMAIL.toLowerCase() || password !== ADMIN_PASSWORD) {
            return alert("Access Denied: Invalid Admin Email or Password.");
        }

        // Try Firebase Auth Login / Auto-Registration with instant fallback
        if (typeof auth !== 'undefined') {
            auth.signInWithEmailAndPassword(email, password)
                .then((userCredential) => {
                    grantAdminAccess(userCredential.user);
                })
                .catch((error) => {
                    console.log('SignIn failed, attempting auto-create for admin:', error.message);
                    auth.createUserWithEmailAndPassword(email, password)
                        .then((userCredential) => {
                            grantAdminAccess(userCredential.user);
                        })
                        .catch((createErr) => {
                            console.warn("Firebase Auth Create failed, granting local admin session:", createErr.message);
                            grantAdminAccess({ email: ADMIN_EMAIL, uid: 'admin_master' });
                        });
                });
        } else {
            grantAdminAccess({ email: ADMIN_EMAIL, uid: 'admin_master' });
        }
    });
}

// === Admin Logout Button ===
if (adminLogoutBtn) {
    adminLogoutBtn.addEventListener('click', () => {
        if (typeof auth !== 'undefined') {
            auth.signOut().catch(error => console.error("Admin logout error:", error));
        }
    });
}

// === Create New Client Account (With Dual Fallback for Instant Local & Online Auth) ===
if (createClientForm) {
    createClientForm.addEventListener('submit', (e) => {
        e.preventDefault();
        showMessage('', false);

        const email = clientEmailInput?.value?.trim();
        const password = clientPasswordInput?.value;
        const plan = clientPlanSelect?.value;
        const currency = clientCurrencyInput?.value || 'PKR';

        if (!email || !password || password.length < 6 || !plan || !currency) {
            return showMessage("Please fill all fields (Password min 6 chars, Currency required).", true);
        }

        const submitButton = createClientForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';

        const createClientViaSecondaryApp = () => {
            try {
                let secApp;
                try {
                    secApp = firebase.app("SecondaryApp");
                } catch (appErr) {
                    secApp = firebase.initializeApp(firebaseConfig, "SecondaryApp");
                }
                const secAuth = secApp.auth();

                secAuth.createUserWithEmailAndPassword(email, password)
                    .then(async (userCredential) => {
                        const newUid = userCredential.user.uid;
                        await secAuth.signOut();

                        if (db) {
                            await db.collection('users').doc(newUid).set({
                                email: email,
                                plan: plan,
                                currency: currency,
                                isBlocked: false,
                                createdAt: firebase.firestore.FieldValue.serverTimestamp()
                            });
                        }

                        showMessage(`Client ${email} created successfully!`, false);
                        if (createClientForm.reset) createClientForm.reset();
                        if (clientPlanSelect) clientPlanSelect.value = 'basic';
                        if (clientCurrencyInput) clientCurrencyInput.value = 'PKR';
                    })
                    .catch((err) => {
                        console.error("Secondary app create user error:", err);
                        showMessage("Error creating client: " + err.message, true);
                    })
                    .finally(() => {
                        submitButton.disabled = false;
                        submitButton.innerHTML = '<i class="fas fa-plus-circle"></i> Create Client';
                    });
            } catch (err) {
                console.error("Fallback error:", err);
                showMessage("Error creating account: " + err.message, true);
                submitButton.disabled = false;
                submitButton.innerHTML = '<i class="fas fa-plus-circle"></i> Create Client';
            }
        };

        if (functions) {
            const createNewUser = functions.httpsCallable('createNewUser');
            createNewUser({ email: email, password: password, plan: plan, currency: currency })
                .then((result) => {
                    if (result.data && result.data.success) {
                        showMessage(`Client ${email} created successfully!`, false);
                        if (createClientForm.reset) createClientForm.reset();
                        if (clientPlanSelect) clientPlanSelect.value = 'basic';
                        if (clientCurrencyInput) clientCurrencyInput.value = 'PKR';
                        submitButton.disabled = false;
                        submitButton.innerHTML = '<i class="fas fa-plus-circle"></i> Create Client';
                    } else {
                        console.warn("Cloud function error, trying SecondaryApp fallback...");
                        createClientViaSecondaryApp();
                    }
                })
                .catch((error) => {
                    console.warn("Cloud function failed, using SecondaryApp fallback:", error.message);
                    createClientViaSecondaryApp();
                });
        } else {
            createClientViaSecondaryApp();
        }
    });
}

function getLocalDateStr(d) {
    if (!d) {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    }
    let dateObj;
    if (d && typeof d.toDate === 'function') {
        dateObj = d.toDate();
    } else if (d && typeof d === 'object' && d.seconds !== undefined) {
        dateObj = new Date(d.seconds * 1000);
    } else if (d instanceof Date) {
        dateObj = d;
    } else {
        dateObj = new Date(d);
    }
    if (isNaN(dateObj.getTime())) return getLocalDateStr(null);

    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

let clientLoadToken = 0;

// === Load Master Client List & Daily 1% Fee Monitoring ===
function loadClientList() {
    if (!loggedInAdmin || !db || !clientsTableBody) return console.log("Cannot load clients: Admin not logged in or DB/Table missing.");

    const todayStr = getLocalDateStr(null);
    const currentToken = ++clientLoadToken;

    db.collection('users').onSnapshot(async (querySnapshot) => {
        if (currentToken !== clientLoadToken) return;

        if (querySnapshot.empty) {
            clientsTableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No client accounts found.</td></tr>';
            updateAdminStatCards(0, 0, 0, 0, 0);
            return;
        }

        let totalClients = 0;
        let activeClients = 0;
        let blockedClients = 0;
        let totalSystemSales = 0;
        let totalSystemFees = 0;

        const seenUids = new Set();
        const clientDocs = [];
        querySnapshot.docs.forEach(doc => {
            const data = doc.data();
            const email = (data.email || doc.id || '').toLowerCase();
            if (email !== ADMIN_EMAIL.toLowerCase() && !email.includes('demo@') && !seenUids.has(doc.id)) {
                seenUids.add(doc.id);
                clientDocs.push(doc);
            }
        });

        if (clientDocs.length === 0) {
            clientsTableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No client accounts found.</td></tr>';
            updateAdminStatCards(0, 0, 0, 0, 0);
            return;
        }

        const rowsHtml = [];

        for (const doc of clientDocs) {
            if (currentToken !== clientLoadToken) return;

            const client = doc.data();
            const clientId = doc.id;
            const clientEmail = client.email || clientId;

            totalClients++;
            const isBlocked = client.isBlocked === true;
            if (isBlocked) blockedClients++;
            else activeClients++;

            const curr = client.currency || 'PKR';
            const bizName = client.businessName || '';
            const bizPhone = client.businessPhone || '';

            // Calculate Today's Sales for this client using local timezone
            let clientTodaySales = 0;
            try {
                const salesSnap = await db.collection('users').doc(clientId).collection('sales').get();
                salesSnap.forEach(sDoc => {
                    const sData = sDoc.data();
                    const sDateStr = getLocalDateStr(sData.createdAt);
                    if (sDateStr === todayStr) {
                        clientTodaySales += (Number(sData.total) || 0);
                    }
                });
            } catch (err) {
                console.error("Error fetching sales for client:", clientId, err);
            }

            totalSystemSales += clientTodaySales;
            const clientTodayFee = clientTodaySales * 0.01;
            totalSystemFees += clientTodayFee;

            // Load Today's 1% Fee payment status from daily_software_fees
            let feeStatus = 'Pending';
            let paidAmount = 0;
            try {
                const feeDoc = await db.collection('users').doc(clientId).collection('daily_software_fees').doc(todayStr).get();
                if (feeDoc.exists) {
                    const fData = feeDoc.data();
                    feeStatus = fData.status || 'Pending';
                    paidAmount = Number(fData.paidAmount) || (feeStatus === 'Paid' ? clientTodayFee : 0);
                }
            } catch (fErr) {
                console.error("Error fetching fee for client:", clientId, fErr);
            }

            const pendingFee = Math.max(0, clientTodayFee - paidAmount);

            let statusBadgeHtml = '';
            if (clientTodayFee > 0 && pendingFee <= 0) {
                statusBadgeHtml = '<span class="badge-paid" style="background:rgba(16,185,129,0.2); color:#10b981; padding:3px 8px; border-radius:10px; font-weight:bold; border:1px solid #10b981;"><i class="fas fa-check-circle"></i> Paid</span>';
            } else if (paidAmount > 0) {
                statusBadgeHtml = `<span style="background:rgba(245,158,11,0.2); color:#f59e0b; padding:3px 8px; border-radius:10px; font-weight:bold; border:1px solid #f59e0b;"><i class="fas fa-adjust"></i> Partial (${curr} ${paidAmount.toFixed(2)})</span>`;
            } else {
                statusBadgeHtml = '<span style="background:rgba(239,68,68,0.2); color:#ef4444; padding:3px 8px; border-radius:10px; font-weight:bold; border:1px solid #ef4444;"><i class="fas fa-clock"></i> Pending</span>';
            }

            const accountBadgeHtml = isBlocked
                ? '<span class="badge-blocked"><i class="fas fa-ban"></i> BLOCKED</span>'
                : '<span class="badge-active"><i class="fas fa-check"></i> Active</span>';

            const blockBtnHtml = isBlocked
                ? `<button class="btn-unblock" data-uid="${clientId}" title="Unblock Client Account"><i class="fas fa-unlock"></i> Unblock</button>`
                : `<button class="btn-block" data-uid="${clientId}" title="Block Client Account"><i class="fas fa-ban"></i> Block</button>`;

            rowsHtml.push(`
                <tr>
                    <td>
                        <strong>${clientEmail}</strong>
                        ${bizName ? `<br><small style="color:var(--text-color-muted);">${bizName}</small>` : ''}
                        ${bizPhone ? `<br><small style="color:var(--text-color-muted);"><i class="fas fa-phone"></i> ${bizPhone}</small>` : ''}
                        <br><small class="muted-text" style="font-size:0.75rem;">ID: ${clientId}</small>
                    </td>
                    <td>
                        <select class="client-plan-select" data-uid="${clientId}" style="padding:4px; border-radius:4px; margin-bottom:4px;">
                            <option value="basic" ${client.plan === 'basic' ? 'selected' : ''}>Basic</option>
                            <option value="standard" ${client.plan === 'standard' ? 'selected' : ''}>Standard</option>
                            <option value="premium" ${client.plan === 'premium' ? 'selected' : ''}>Premium</option>
                        </select><br>
                        <input type="text" class="client-currency-input" value="${curr}" data-uid="${clientId}" maxlength="5" style="width: 65px; padding:3px;">
                    </td>
                    <td><strong style="color:var(--text-color);">${curr} ${clientTodaySales.toFixed(2)}</strong></td>
                    <td><strong style="color:var(--primary-color);">${curr} ${clientTodayFee.toFixed(2)}</strong></td>
                    <td>${statusBadgeHtml}</td>
                    <td>${accountBadgeHtml}</td>
                    <td>
                        <div style="display:flex; flex-wrap:wrap; gap:4px; align-items:center;">
                            ${blockBtnHtml}
                            <button class="btn-primary btn-save-client" data-uid="${clientId}" style="display: none;" title="Save Plan/Currency"><i class="fas fa-save"></i></button>
                            <button class="btn-secondary btn-change-password" data-uid="${clientId}" title="Set New Password"><i class="fas fa-key"></i></button>
                            <button class="btn-delete btn-delete-client" data-uid="${clientId}" title="Delete Client"><i class="fas fa-trash"></i></button>
                        </div>
                    </td>
                </tr>
            `);
        }

        if (currentToken === clientLoadToken) {
            clientsTableBody.innerHTML = rowsHtml.join('');
            updateAdminStatCards(totalClients, activeClients, blockedClients, totalSystemSales, totalSystemFees);
        }
    }, (error) => {
        console.error("Error loading client list:", error);
        clientsTableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Error loading clients.</td></tr>';
    });
}

function updateAdminStatCards(total, active, blocked, sales, fee) {
    const elTotal = document.getElementById('stat-total-clients');
    const elActive = document.getElementById('stat-active-clients');
    const elBlocked = document.getElementById('stat-blocked-clients');
    const elSales = document.getElementById('stat-today-system-sales');
    const elFee = document.getElementById('stat-today-system-fee');

    if (elTotal) elTotal.textContent = total;
    if (elActive) elActive.textContent = active;
    if (elBlocked) elBlocked.textContent = blocked;
    if (elSales) elSales.textContent = 'PKR ' + sales.toFixed(2);
    if (elFee) elFee.textContent = 'PKR ' + fee.toFixed(2);
}

// === Handle Client List Actions (Block/Unblock, Plan/Currency Change, Password, Delete) ===
if (clientsTableBody) {
    clientsTableBody.addEventListener('change', (e) => {
        if (e.target.classList.contains('client-plan-select') || e.target.classList.contains('client-currency-input')) {
            const uid = e.target.getAttribute('data-uid');
            const saveBtn = clientsTableBody.querySelector(`.btn-save-client[data-uid="${uid}"]`);
            if (saveBtn) saveBtn.style.display = 'inline-flex';
        }
    });

    clientsTableBody.addEventListener('click', (e) => {
        const blockBtn = e.target.closest('.btn-block');
        const unblockBtn = e.target.closest('.btn-unblock');
        const saveBtn = e.target.closest('.btn-save-client');
        const changePassBtn = e.target.closest('.btn-change-password');
        const deleteBtn = e.target.closest('.btn-delete-client');

        // --- Handle Block button ---
        if (blockBtn) {
            const uid = blockBtn.getAttribute('data-uid');
            const clientEmail = blockBtn.closest('tr')?.cells[0]?.querySelector('strong')?.textContent || 'this client';
            if (confirm(`BLOCK ${clientEmail}? The client will be unable to log in until unblocked. All data remains safe.`)) {
                blockBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>'; blockBtn.disabled = true;
                db.collection('users').doc(uid).update({
                    isBlocked: true,
                    blockedReason: "1% software usage fee pending."
                }).then(() => alert(`Account for ${clientEmail} has been BLOCKED!`))
                .catch(err => alert("Error blocking client: " + err.message))
                .finally(() => { blockBtn.disabled = false; });
            }
        }

        // --- Handle Unblock button ---
        if (unblockBtn) {
            const uid = unblockBtn.getAttribute('data-uid');
            const clientEmail = unblockBtn.closest('tr')?.cells[0]?.querySelector('strong')?.textContent || 'this client';
            if (confirm(`UNBLOCK ${clientEmail}? Full access will be restored.`)) {
                unblockBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>'; unblockBtn.disabled = true;
                db.collection('users').doc(uid).update({
                    isBlocked: false
                }).then(() => alert(`Account for ${clientEmail} is now UNBLOCKED!`))
                .catch(err => alert("Error unblocking client: " + err.message))
                .finally(() => { unblockBtn.disabled = false; });
            }
        }

        // --- Handle Save button ---
        if (saveBtn) {
            const uid = saveBtn.getAttribute('data-uid');
            const row = saveBtn.closest('tr');
            if (!row || !uid || !db) return;
            const planSelect = row.querySelector('.client-plan-select');
            const currencyInput = row.querySelector('.client-currency-input');
            const newPlan = planSelect?.value;
            const newCurrency = currencyInput?.value.trim();
            if (!newCurrency || newCurrency.length > 5 || !newPlan) return alert('Invalid plan or currency.');

            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>'; saveBtn.disabled = true;
            db.collection('users').doc(uid).update({ plan: newPlan, currency: newCurrency })
            .then(() => { saveBtn.style.display = 'none'; alert("Client profile updated!"); })
            .catch((error) => { console.error("Error updating client:", error); alert("Error saving."); })
            .finally(() => { saveBtn.innerHTML = '<i class="fas fa-save"></i>'; saveBtn.disabled = false; });
        }

        // --- Handle Change Password button ---
        if (changePassBtn) {
            const uid = changePassBtn.getAttribute('data-uid');
            const clientEmail = changePassBtn.closest('tr')?.cells[0]?.querySelector('strong')?.textContent || 'this client';
            const newPassword = prompt(`Enter NEW password for ${clientEmail} (min 6 chars):`);

            if (newPassword && newPassword.length >= 6) {
                 changePassBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>'; changePassBtn.disabled = true;
                 if (functions) {
                     const updateUserPassword = functions.httpsCallable('updateUserPassword');
                     updateUserPassword({ uid: uid, newPassword: newPassword })
                        .then(result => {
                            if (result.data && result.data.success) {
                                alert(`Password for ${clientEmail} updated successfully!`);
                            } else {
                                alert(`Error updating password.`);
                            }
                        })
                        .catch(error => {
                            console.error("Update Pass Fn Error:", error);
                            alert("Cloud function not available on project.");
                        })
                        .finally(() => { changePassBtn.innerHTML = '<i class="fas fa-key"></i>'; changePassBtn.disabled = false; });
                 } else {
                     alert("Functions SDK not configured.");
                     changePassBtn.innerHTML = '<i class="fas fa-key"></i>'; changePassBtn.disabled = false;
                 }
            } else if (newPassword) { alert("Password must be at least 6 characters long."); }
        }

        // --- Handle Delete button ---
        if (deleteBtn) {
            const uid = deleteBtn.getAttribute('data-uid');
            const clientEmail = deleteBtn.closest('tr')?.cells[0]?.querySelector('strong')?.textContent || 'this client';
            if (confirm(`DELETE ${clientEmail} PERMANENTLY? This deletes account data from database!`)) {
                deleteBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>'; deleteBtn.disabled = true;

                if (!db) return alert("Database not ready.");

                db.collection('users').doc(uid).delete()
                    .then(() => {
                        alert(`Account for ${clientEmail} has been deleted permanently!`);
                    })
                    .catch(err => {
                        console.error("Error deleting user:", err);
                        alert("Error deleting user: " + err.message);
                    })
                    .finally(() => {
                        if (deleteBtn) {
                            deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
                            deleteBtn.disabled = false;
                        }
                    });
            }
        }
    });
}

function showMessage(message, isError = false) {
    if (!createClientMessage) return;
    createClientMessage.textContent = message;
    createClientMessage.className = isError ? 'error-message' : 'success-message';
}