// FingerprintLogin.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./FingerprintLogin.css";
import fingerprintImg from "./image/fingerprint.png";
import Header from "./Header";

const API_BASE = import.meta.env.VITE_API_BASE;

export default function FingerprintLogin() {
  const TEXT = {
    ready: "Waiting for traveler fingerprint…",
    scanning: "Scanning fingerprint...",
    verifying: "Verifying identity...",
    notRecognized: "Fingerprint not recognized. Please try again.",
    notLinked: "No passport is linked to this fingerprint.",
    deviceError:
      "Cannot reach the device or server. Check connection and try again.",
    buttonIdle: "Scan Fingerprint",
    buttonLoading: "Verifying...",
  };
//النص المعروض حاليًا للمستخدم (جاهز – فحص – تحقق – خطأ)
  const [status, setStatus] = useState(TEXT.ready);
  //لمنع الضغط المتكرر على زر الفحص أثناء التنفيذ
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
//زر تسجيل الخروج (Logout)
const goToFingerprint = () => {
  // ✅ امسحي بيانات الضابط
  localStorage.removeItem("officer");

  // ✅ احتياط إذا بتستعملي employee أو token بمكان ثاني
  localStorage.removeItem("employee");
  localStorage.removeItem("token");

  navigate("/border-login", { replace: true });
};

//الخطوة الأولى: بدء الفحص
  const handleScan = async () => {
    setLoading(true);
    setStatus(TEXT.scanning);

    try {
      // الخطوة الثانية: التواصل مع جهاز البصمة
      const espRes = await fetch(`${API_BASE}/api/device/verify`);
      const espData = await espRes.json();

    
//الخطوة الثالثة: التحقق من النتيجة
      if (espData?.status === "success" && espData?.id) {
        //يتم الانتقال لمرحلة التحقق من الهوية
        setStatus(TEXT.verifying);

        // 2)الخطوة الرابعة: جلب بيانات الجواز
        const apiRes = await fetch(
          `${API_BASE}/api/fingerprints/by-sensor/${espData.id}`
        );

        if (apiRes.ok) {
          const passport = await apiRes.json();
          navigate("/passport-data", { state: { passport } });
        } else {
          setStatus(TEXT.notLinked);
        }
      } else {//إذا لم يتم التعرف على البصمة
        setStatus(TEXT.notRecognized);
      }
    } catch (err) {
      console.error(err);
      //في حال حدوث خطأ تقني
      setStatus(TEXT.deviceError);
      //إنهاء العملية
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fp-login-scope">
      <Header />

      <button className="logout-btn" onClick={goToFingerprint}>
        Logout
      </button>

      <div className="page fingerprint-page">
        <div className="fingerprint-box fade-in">
          <h2>Traveler Identity Verification</h2>

          <img src={fingerprintImg} alt="Fingerprint" className="fingerprint-img" />

          <p style={{ minHeight: 48 }}>{status}</p>

          <button className="btn enroll" onClick={handleScan} disabled={loading}>
            {loading ? TEXT.buttonLoading : TEXT.buttonIdle}
          </button>
        </div>
      </div>
    </div>
  );
}
