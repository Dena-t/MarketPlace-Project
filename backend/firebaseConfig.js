import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js';
import { getDatabase } from 'https://www.gstatic.com/firebasejs/10.13.1/firebase-database.js';

const firebaseConfig = {
    apiKey: "AIzaSyCxFcQ6vJodZQEdXVFjlrmNyoHXomULeno",
    authDomain: "integrationlm.firebaseapp.com",
    databaseURL: "https://integrationlm-default-rtdb.firebaseio.com",
    projectId: "integrationlm",
    storageBucket: "integrationlm.appspot.com",
    messagingSenderId: "926764714414",
    appId: "1:926764714414:web:aec0690f23d77d4a3ca03f",
    measurementId: "G-E6QY45TZYG"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);

export { auth, database };
