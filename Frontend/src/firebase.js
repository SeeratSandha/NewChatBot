import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyAgobpn2afG_7dnptBACV-63qAFVnz1kas",
    authDomain: "nexi-chat.firebaseapp.com",
    projectId: "nexi-chat",
    storageBucket: "nexi-chat.firebasestorage.app",
    messagingSenderId: "322571743267",
    appId: "1:322571743267:web:a88a8d6f93913e23054196",
    measurementId: "G-Y8HSFX302L"
  };

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);