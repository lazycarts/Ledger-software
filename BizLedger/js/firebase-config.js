// js/firebase-config.js

// Yahan apni Firebase config keys paste karen
// Your web app's Firebase configuration
  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
  // New Firebase Project: lazypos-3b4be
  const firebaseConfig = {
    apiKey: "AIzaSyD2hIDGzfClXdSUd2T8ngq-v6Zq_RwwyTs",
    authDomain: "lazypos-3b4be.firebaseapp.com",
    projectId: "lazypos-3b4be",
    storageBucket: "lazypos-3b4be.firebasestorage.app",
    messagingSenderId: "629032342051",
    appId: "1:629032342051:web:9e4ff5cf37da9045075796",
    measurementId: "G-91MNX9Y39W"
  };

// Firebase ko initialize karen
const app = firebase.initializeApp(firebaseConfig);

// Zaroori services ko initialize karke export karen
const auth = firebase.auth();
const db = firebase.firestore();
// const storage = firebase.storage(); // Isko bhi add kar len, logo upload ke liye chahye hoga

// Offline Capability (Requirement 7) ko enable karen
db.enablePersistence()
  .catch((err) => {
    if (err.code == 'failed-precondition') {
      console.warn('Firestore offline persistence failed: Multiple tabs open');
    } else if (err.code == 'unimplemented') {
      console.error('Firestore offline persistence is not supported in this browser.');
    }
  });

// Global Non-Intrusive Toast Notification System
function showToast(message, type = 'info') {
    if (!message) return;
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const msgLower = message.toString().toLowerCase();

    let toastClass = 'toast-info';
    let iconClass = 'fas fa-info-circle';

    if (type === 'success' || msgLower.includes('added') || msgLower.includes('saved') || msgLower.includes('completed') || msgLower.includes('updated') || msgLower.includes('created') || msgLower.includes('received') || msgLower.includes('processed') || msgLower.includes('success')) {
        toastClass = 'toast-success';
        iconClass = 'fas fa-check-circle';
    } else if (type === 'error' || msgLower.includes('error') || msgLower.includes('failed') || msgLower.includes('missing') || msgLower.includes('invalid') || msgLower.includes('denied') || msgLower.includes('out of stock') || msgLower.includes('too short')) {
        toastClass = 'toast-error';
        iconClass = 'fas fa-exclamation-triangle';
    } else if (msgLower.includes('empty') || msgLower.includes('select') || msgLower.includes('fill') || msgLower.includes('required') || msgLower.includes('enter')) {
        toastClass = 'toast-warning';
        iconClass = 'fas fa-exclamation-circle';
    }

    toast.className = `toast-notification ${toastClass}`;
    toast.innerHTML = `
        <i class="${iconClass} toast-icon"></i>
        <span class="toast-message">${message}</span>
    `;

    container.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    const removeToast = () => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    };

    toast.addEventListener('click', removeToast);
    setTimeout(removeToast, 3500);
}

// Override native window.alert so browser popups never interrupt user
window.alert = function(msg) {
    showToast(msg);
};