// functions/index.js (Cloud Function Code - Final)

const functions = require("firebase-functions");
const admin = require("firebase-admin");

// Initialize Firebase Admin SDK (Only runs once on deployment)
try {
  // Attempt to initialize only if not already initialized
  if (admin.apps.length === 0) {
    admin.initializeApp();
    console.log("Firebase Admin initialized.");
  }
} catch (e) {
  console.error("Firebase Admin initialization error:", e);
}


/**
 * Creates a new user in Firebase Authentication and sets initial data in Firestore.
 * Callable directly from the client-side admin panel.
 */
exports.createNewUser = functions.https.onCall(async (data, context) => {
  // 1. Authentication Check: Ensure the caller is authenticated.
  //    IMPORTANT: Add a proper admin check here for production!
  //    (e.g., using custom claims set on your admin account)
  if (!context.auth) {
     console.error("Permission denied (createNewUser): Caller not authenticated.");
     // Throwing an HttpsError automatically informs the client
     throw new functions.https.HttpsError('unauthenticated', 'The function must be called while authenticated.');
  }
  // Example basic admin email check (less secure than claims):
  /*
  const adminEmail = "bizologyxsolutions@gmail.com"; // YOUR ADMIN EMAIL
  if (context.auth.token.email !== adminEmail) {
      console.error("Permission denied (createNewUser): Caller is not admin:", context.auth.token.email);
      throw new functions.https.HttpsError('permission-denied', 'Must be an admin to create users.');
  }
  */
  console.log(`Admin user ${context.auth.token.email} calling createNewUser.`);


  // 2. Input Validation
  const email = data.email;
  const password = data.password;
  const plan = data.plan || "basic";
  const currency = data.currency || "$";

  if (!email || typeof email !== 'string' || !password || typeof password !== 'string' || password.length < 6) {
    console.error("Invalid input (email/password):", {email: typeof email, passLength: password?.length});
    throw new functions.https.HttpsError('invalid-argument', 'Valid email and password (min 6 chars) required.');
  }
   if (!['basic', 'standard', 'premium'].includes(plan)) {
       throw new functions.https.HttpsError('invalid-argument', 'Invalid plan specified.');
   }
   if (typeof currency !== 'string' || currency.length === 0 || currency.length > 5) {
        throw new functions.https.HttpsError('invalid-argument', 'Invalid currency specified (max 5 chars).');
   }


  try {
    // 3. Create User in Firebase Authentication
    console.log(`Creating Auth user for: ${email}`);
    const userRecord = await admin.auth().createUser({
      email: email,
      password: password,
      emailVerified: false, // User needs to verify later if needed
      disabled: false,
    });
    console.log("Successfully created new auth user:", userRecord.uid);

    // 4. Create User Document in Firestore
    console.log(`Creating Firestore doc for UID: ${userRecord.uid}`);
    await admin.firestore().collection("users").doc(userRecord.uid).set({
      email: email, // Store email for easier lookup (optional)
      plan: plan,
      currency: currency,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      // Add default empty business profile fields
      businessName: "",
      businessAddress: "",
      businessPhone: ""
    });
    console.log("Firestore document created successfully.");

    // 5. Optional: Set Custom Claim (If using claim-based security later)
    // await admin.auth().setCustomUserClaims(userRecord.uid, { plan: plan, role: 'client' });
    // console.log("Custom claims set.");

    // 6. Return Success with UID
    return { success: true, uid: userRecord.uid };

  } catch (error) {
    console.error("Error creating new user:", error);
    let code = 'unknown';
    let message = error.message || "An unknown error occurred during user creation.";
    if (error.code === "auth/email-already-exists") {
      code = 'already-exists';
      message = "This email address is already in use.";
    } else if (error.code === "auth/invalid-password") {
      code = 'invalid-argument';
      message = "Password must be at least 6 characters long.";
    }
    throw new functions.https.HttpsError(code, message, error.message || String(error));
  }
});


/**
 * Deletes a user from Firebase Authentication and their Firestore data.
 * Callable by admin.
 */
exports.deleteUser = functions.https.onCall(async (data, context) => {
    // --- Security Check ---
    if (!context.auth) {
         throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
    }
    console.log(`Admin user ${context.auth.token.email} calling deleteUser.`);

    const uid = data.uid;
    if (!uid || typeof uid !== 'string') {
        throw new functions.https.HttpsError('invalid-argument', 'User ID is required.');
    }

    try {
        // 1. Delete Auth User
        console.log(`Attempting to delete Auth user: ${uid}`);
        await admin.auth().deleteUser(uid);
        console.log(`Successfully deleted Auth user: ${uid}`);

        // 2. Delete Firestore User Document
        console.log(`Attempting to delete Firestore doc: users/${uid}`);
        await admin.firestore().collection("users").doc(uid).delete();
        console.log(`Successfully deleted Firestore doc: users/${uid}`);

        return { success: true };

    } catch (error) {
        console.error(`Error deleting user ${uid}:`, error);
        if (error.code === 'auth/user-not-found') {
             // Attempt to delete Firestore data anyway if Auth user is already gone
             try {
                 await admin.firestore().collection("users").doc(uid).delete();
                 console.log(`Deleted Firestore doc for non-existent Auth user: ${uid}`);
                 return { success: true, message: "User deleted from database." };
             } catch (fsError) {
                 console.error("Error deleting firestore doc:", fsError);
             }
        }
        let code = 'unknown';
        let message = error.message || "Could not delete user.";
        throw new functions.https.HttpsError(code, message, error.message || String(error));
    }
});

/**
 * Updates a specified user's password. Callable by admin.
 */
exports.updateUserPassword = functions.https.onCall(async (data, context) => {
     // --- Security Check ---
     if (!context.auth) {
         throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
     }
     console.log(`Admin user ${context.auth.token.email} calling updateUserPassword.`);

    const uid = data.uid;
    const newPassword = data.newPassword;

    if (!uid || typeof uid !== 'string' || !newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
        throw new functions.https.HttpsError('invalid-argument', 'User ID and new password (min 6 chars) required.');
    }

    try {
        console.log(`Attempting to update password for user: ${uid}`);
        await admin.auth().updateUser(uid, {
            password: newPassword,
        });
        console.log(`Successfully updated password for user: ${uid}`);
        return { success: true };

    } catch (error) {
        console.error(`Error updating password for ${uid}:`, error);
        let code = 'unknown';
        let message = error.message || "Could not update password.";
         if (error.code === 'auth/user-not-found') {
             code = 'not-found';
             message = "User not found in Authentication.";
         }
        throw new functions.https.HttpsError(code, message, error.message || String(error));
    }
});