// js/auth.js (Final Version - Login Only)

// === 1. Get DOM Elements ===
const loginContainer = document.getElementById('login-container');
const appContainer = document.getElementById('app-container');
const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-btn');
const ADMIN_EMAIL = "lazycarts@gmail.com";

// === 2. Auth State Observer (The "Gatekeeper") ===
auth.onAuthStateChanged(async (user) => {
    if (user) {
        console.log("User is logged in:", user.email);

        // Skip block check for Admin email
        if (typeof ADMIN_EMAIL !== 'undefined' && user.email === ADMIN_EMAIL) {
            if (appContainer) appContainer.style.display = 'flex';
            if (loginContainer) loginContainer.style.display = 'none';
            return;
        }

        // Check if user is blocked in Firestore
        try {
            if (db) {
                const uDoc = await db.collection('users').doc(user.uid).get();
                if (uDoc.exists && uDoc.data().isBlocked === true) {
                    console.warn("User account is BLOCKED!");
                    await auth.signOut();
                    localStorage.removeItem('activeStaffSession');

                    const blockedModal = document.getElementById('blocked-account-modal');
                    if (blockedModal) blockedModal.style.display = 'flex';
                    else alert("Aapka account 1% fee pending hone ki wajah se block kar diya gaya hai! Pehla fee pay karein ya Admin se rabta karein.");

                    if (appContainer) appContainer.style.display = 'none';
                    if (loginContainer) loginContainer.style.display = 'block';
                    return;
                }
            }
        } catch (err) {
            console.error("Error checking user block status:", err);
        }

        const blockedModal = document.getElementById('blocked-account-modal');
        if (blockedModal) blockedModal.style.display = 'none';

        if (appContainer) appContainer.style.display = 'flex';
        if (loginContainer) loginContainer.style.display = 'none';
        
        const userEmailElement = document.getElementById('user-email');
        if (userEmailElement) userEmailElement.innerText = user.email;

        if (typeof initializeAppLogic === 'function') {
            initializeAppLogic(user);
        } else {
            console.error("initializeAppLogic function not found in app.js!");
            alert("Error initializing application. Please contact support.");
        }

    } else {
        console.log("User is logged out");
        if (appContainer) appContainer.style.display = 'none';
        if (loginContainer) loginContainer.style.display = 'block';
    }
});


// === 3. Login Form Logic (Supports Main Users & Staff Members) ===
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const emailInput = document.getElementById('login-email');
        const passwordInput = document.getElementById('login-password');
        if (!emailInput || !passwordInput) return;

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        try {
            // 1. Try Firebase Auth Sign-in (For Main Account / Owner / Admin)
            await auth.signInWithEmailAndPassword(email, password);
            console.log('Main user login successful:', email);
            localStorage.removeItem('activeStaffSession');
        } catch (error) {
            console.log("Firebase Auth failed, checking Staff credentials in Firestore...");
            
            // 2. Check if this is a Staff Member created by a Business Owner
            try {
                // Fetch all users to check their staff subcollection (bypasses collectionGroup index requirement)
                const usersSnapshot = await db.collection('users').get();
                let matchingStaffData = null;
                let ownerUserId = null;

                for (const userDoc of usersSnapshot.docs) {
                    const staffSnap = await userDoc.ref.collection('staff').where('email', '==', email).get();
                    if (!staffSnap.empty) {
                        const sDoc = staffSnap.docs.find(d => d.data().password === password);
                        if (sDoc) {
                            matchingStaffData = sDoc.data();
                            ownerUserId = userDoc.id;
                            break;
                        }
                    }
                }

                if (matchingStaffData && ownerUserId) {
                    console.log("Staff login successful!", matchingStaffData);

                    // Save active staff session in localStorage
                    const staffSession = {
                        isStaff: true,
                        email: matchingStaffData.email,
                        role: matchingStaffData.role,
                        allowedPages: matchingStaffData.allowedPages || [],
                        ownerUserId: ownerUserId
                    };
                    localStorage.setItem('activeStaffSession', JSON.stringify(staffSession));

                    // Hide login screen and launch app logic
                    if (loginContainer) loginContainer.style.display = 'none';
                    if (appContainer) appContainer.style.display = 'flex';
                    
                    const userEmailElement = document.getElementById('user-email');
                    if (userEmailElement) userEmailElement.innerText = `${matchingStaffData.email} (${matchingStaffData.role})`;

                    if (typeof initializeAppLogic === 'function') {
                        initializeAppLogic({ uid: ownerUserId, email: matchingStaffData.email, isStaff: true });
                    }
                    return;
                }
            } catch (staffErr) {
                console.error("Error verifying staff login:", staffErr);
            }

            alert('Invalid email or password. Please try again.');
        }
    });
}


// === 4. Logout Button Logic ===
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('activeStaffSession');
        auth.signOut()
            .then(() => {
                console.log('Logout successful');
                if (appContainer) appContainer.style.display = 'none';
                if (loginContainer) loginContainer.style.display = 'block';
            })
            .catch((error) => {
                console.log('Firebase signOut info:', error.message);
                if (appContainer) appContainer.style.display = 'none';
                if (loginContainer) loginContainer.style.display = 'block';
            });
    });
}


// === 5. Helper Function (Called by Admin or future setup) ===
// Creates the initial database entry for a NEW user
// This function might be called manually or from your admin panel's JS
function createInitialUserData(user) {
    if (!user || !user.uid || !db) {
        console.error("Cannot create initial user data: Invalid user object or DB not available.");
        return;
    }
    // Set default values in the user's document
    db.collection('users').doc(user.uid).set({
        email: user.email,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        plan: 'basic', // Default plan
        currency: 'PKR' // Default currency
        // Add default business profile fields?
        // businessName: '',
        // businessAddress: '',
        // businessPhone: ''
    })
    .then(() => {
        console.log(`Initial profile created in database for ${user.email}`);
    })
    .catch((error) => {
        console.error(`Error creating initial user profile for ${user.email}:`, error);
    });
}

// Signup-related code and toggle links are removed.