// main.jsx
import React from "react";//مكتبة بناء واجهات المستخدم
import ReactDOM from "react-dom/client";
import "./index.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
//فعّل التنقل بين صفحات التطبيق باستخدام رابط المتصفح
//حاوية تحتوي المسارات
//Define a specific path + which component opens at it
import App from "./App";
import NewPassport from "./NewPassport";
import Fingerprint from "./Fingerprint";
import FingerprintLogin from "./FingerprintLogin";
import PassportData from "./PassportData";
import UserPage from "./UserPage"; 
import TempPassportPage from "./TempPassportPage";
import CivilLogin from "./CivilLogin";
import BorderLogin from "./BorderLogin";
import PassportEmp from "./passport-emp"; 
import StampForm from "./StampForm";
import StampData from "./StampData";

//هل المستخدم داخل دومين المستخدم النهائي
if (window.location.hostname === "user.e-passport.me") {
  //تعطيل استدعاء الـ API
  const originalFetch = window.fetch;
//إعادة تعريف fetch
//يعني أي طلب API سيمر من هنا
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : (input?.url || "");

    // امنعي أي استدعاء API قديم
    if (
      url.includes("localhost:5000") ||
      url.includes("/api/") ||
      url.startsWith("http://localhost:5000")
    ) {
      console.warn("Blocked API request on user domain:", url);
      return Promise.reject(
        new Error("API is disabled on user.e-passport.me (Blockchain only).")
      );
    }

    return originalFetch(input, init);//يسمح فقط بالطلبات الآمنة
  };
}
ReactDOM.createRoot(document.getElementById("root")).render(   //Run the application and link it to root.
  <React.StrictMode>
    <Router>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/newpassport" element={<NewPassport />} />
        <Route path="/fingerprint" element={<Fingerprint />} /> 
        <Route path="/fingerprint-login" element={<FingerprintLogin />} /> 
        <Route path="/passport-data" element={<PassportData />} />
        <Route path="/UserPage" element={<UserPage />} />
        <Route path="/loading-passport" element={<TempPassportPage />} />
        <Route path="/civil-login" element={<CivilLogin />} />
        <Route path="/border-login" element={<BorderLogin />} />
        <Route path="/passport-emp" element={<PassportEmp />} /> 
        <Route path="/stamp-form" element={<StampForm />} />
        <Route path="/StampData" element={<StampData />} />

      </Routes>
    </Router>
  </React.StrictMode>
);




//SPA (Single Page Application) باستخدام React
