// Firebase Configuration — Replace with your project config
const firebaseConfig = {
  apiKey: "AIzaSyCqFwAq5S80LGjNmxHTR_JMpRa7SZ2kZzs",
  authDomain: "newdata-1e0e1.firebaseapp.com",
  projectId: "newdata-1e0e1",
  storageBucket: "newdata-1e0e1.firebasestorage.app",
  messagingSenderId: "535523268219",
  appId: "1:535523268219:web:232529d34d70b896b574de",
  measurementId: "G-ENJL08MBZV"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// Toast notification
function showToast(message, type = 'success') {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i> ${message}`;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}
