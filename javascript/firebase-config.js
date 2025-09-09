// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyBAU_i4Ut4paG6ZMlcPdaiFRmkP2zm7hsY",
  authDomain: "teachstudbook.firebaseapp.com",
  projectId: "teachstudbook",
  storageBucket: "teachstudbook.firebasestorage.app",
  messagingSenderId: "118084873104",
  appId: "1:118084873104:web:2d15e33b1ffe98e9cae115",
  measurementId: "G-0RKKJV7QH5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);