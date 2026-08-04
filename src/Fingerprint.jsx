// Fingerprint.jsx
import React, { useMemo, useState } from "react";//لتثبيت النصوص وعدم إعادة إنشائها
//لإدارة الحالات
import { useNavigate, useLocation } from "react-router-dom";//لاستقبال idNumber من الصفحة السابقة
import "./Fingerprint.css";
import fingerprintImg from "./image/fingerprint.png";
import Header from "./Header";
import { api } from "./api";


//عنوان السيرفر (Backend)
const API_BASE = import.meta.env.VITE_API_BASE;


//يعرض للمستخدم ماذا يفعل الجهاز الآن
export default function Fingerprint() {
  const TEXT = useMemo(
    () => ({
      idle: "Press Start Enrollment to begin fingerprint capture.",
      scan1Prep: "Place your finger on the sensor.",
      scan2Prep: "Place the same finger again to confirm.",
      scanning: "Scanning fingerprint...",
      processing: "Processing scan...",
      saving: "Finalizing enrollment...",
      enrolled: "Fingerprint enrollment completed successfully.",
      deviceError: "Cannot reach the device. Check Wi-Fi and IP.",
      mappingError: "Enrollment succeeded, but saving the mapping failed.",
      missingId: "Missing ID Number. Please go back and start again.",
    }),
    []
  );
//النص المعروض للمستخدم
  const [status, setStatus] = useState(TEXT.idle);
  //نوع الرسالة
  const [statusType, setStatusType] = useState("info"); // info | success | error
  const [loading, setLoading] = useState(false);
  //يحدد مرحلة التسجيل
  const [step, setStep] = useState(1);
  //هل تمت العملية بنجاح أم لا
  const [enrolled, setEnrolled] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
//استلام رقم الهوية
  // لازم يجي من الصفحة السابقة
  const idNumber = location.state?.idNumber || "";

  // نحاول نجيب بيانات الشخص لو متوفرة (من الصفحة السابقة)
  const passedUser = location.state?.user || null; 
  const passedPassport = location.state?.passport || null; 
//تصنيف الرسائل (UI Logic)
  const classifyMessage = (msg = "", st = "") => {
    if (st === "success") return "success";
    const m = String(msg || "").toLowerCase();
    if (
      m.includes("first scan") ||
      m.includes("remove finger") ||
      m.includes("waiting") ||
      m.includes("place") ||
      m.includes("scan") ||
      m.includes("processing")
    ) {
      return "info";
    }
    return "error";
  };
//دوال أمان للـ API
  /*const safeJson = async (res) => {
    try {
      return await res.json();
    } catch {
      return null;
    }
  };

  const readErrorMessage = async (res) => {
    // نحاول JSON أولًا، وإلا نص
    const j = await safeJson(res);
    if (j && (j.error || j.message)) return j.error || j.message;
    try {
      const t = await res.text();
      return t || `Request failed (${res.status})`;
    } catch {
      return `Request failed (${res.status})`;
    }
  };*/

  //هل الجواز موجود في DB؟
const ensurePassportExists = async () => {
  try {
    await api.get(`/api/passports/${encodeURIComponent(idNumber)}`);
    return true;
  } catch (e) {
    // إذا غير 404 -> مشكلة ثانية (مثلاً 401 Unauthorized)
    if (e?.response?.status !== 404) {
      const msg = e?.response?.data?.error || e?.message || "Failed to check passport";
      throw new Error(msg);
    }
  }

  // إذا وصلنا هون يعني 404 -> لازم ننشئ placeholder
  let user = passedUser;

  if (!user) {
    try {
      const uRes = await api.get(`/api/users/${encodeURIComponent(idNumber)}`);
      user = uRes.data;
    } catch {}
  }

  const p = passedPassport || {};

  const payload = {
    fullName: p.fullName || user?.fullName || "UNKNOWN",
    idNumber,
    birthPlace: p.birthPlace || user?.birthPlace || "UNKNOWN",
    motherName: p.motherName || user?.motherName || "UNKNOWN",
    dob: p.dob || user?.dob || "1900-01-01",
    gender: p.gender || user?.gender || "M",
    passportNumber: p.passportNumber || null,
    issueDate: p.issueDate || null,
    expiryDate: p.expiryDate || null,
    createdBy: p.createdBy || null,
  };

  try {
    await api.post("/api/passports", payload);
  } catch (e) {
    // 409 OK (موجود)
    if (e?.response?.status !== 409) {
      const msg = e?.response?.data?.error || e?.message || "Failed to create passport placeholder";
      throw new Error(msg);
    }
  }

  return true;
};



 
const saveFingerprintToDB = async (sensorId) => {
  try {
    await api.post("/api/fingerprint-map", { idNumber, sensorId });
  } catch (e) {
    const msg = e?.response?.data?.error || e?.message || "DB save failed";
    throw new Error(msg);
  }
};


  const handleEnroll = async () => {
    if (!idNumber) {
      setStatus(TEXT.missingId);
      setStatusType("error");
      return;
    }

    setLoading(true);

    try {
      console.log("API_BASE =", API_BASE, "idNumber =", idNumber);

     if (step === 1) {
  setStatus(TEXT.scan1Prep);
  setStatusType("info");

  const { data } = await api.get("/api/device/enroll", { params: { step: 1 } });

  const msg = data?.message || TEXT.processing;
  setStatus(msg);
  setStatusType(classifyMessage(msg, data?.status));

  if (data?.status === "success" || data?.status === "info") {
    setStep(2);
    setStatus(TEXT.scan2Prep);
    setStatusType("info");
  }
}

     else if (step === 2) {
  setStatus(TEXT.scan2Prep);
  setStatusType("info");

  const { data: data2 } = await api.get("/api/device/enroll", { params: { step: 2 } });

  const msg2 = data2?.message || TEXT.processing;
  setStatus(msg2);
  setStatusType(classifyMessage(msg2, data2?.status));

  if (data2?.status === "success") {
    let finalId = data2.id ?? data2.sensorId;

    // verify (اختياري)
    try {
      const { data: vData } = await api.get("/api/device/verify");
      if (vData?.status === "success" && vData?.id !== undefined) {
        finalId = vData.id;
      }
    } catch {}

    if (finalId === undefined || finalId === null || finalId === "") {
      throw new Error("Missing final sensor id");
    }

    await ensurePassportExists();
    await saveFingerprintToDB(finalId);

    setStatus(TEXT.enrolled);
    setStatusType("success");
    setEnrolled(true);
  } else {
    setStatus("Enrollment failed. Please try again.");
    setStatusType("error");
    setStep(1);
  }
}

    } catch (err) {
      console.error(err);
 const msg =
  err?.response?.data?.error ||
  err?.response?.data?.message ||
  err?.message ||
  TEXT.deviceError;


      // لو المشكلة من المابينغ خليه واضح
      if (String(msg).toLowerCase().includes("passport") || String(msg).toLowerCase().includes("mapping")) {
        setStatus(`${TEXT.mappingError} (${msg})`);
      } else {
        setStatus(msg);
      }

      setStatusType("error");
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const getButtonText = () => {
    if (loading) {
      if (step === 1) return TEXT.scanning;
      if (step === 2) return TEXT.saving;
      return TEXT.processing;
    }
    return step === 1 ? "Start Enrollment" : "Confirm Fingerprint";
  };

  return (
    <div className="fp-scope">
      <div className="page">
        <Header />

        <div className="fingerprint-box fade-in">
          <h2>Fingerprint Enrollment</h2>

          <img src={fingerprintImg} alt="Fingerprint" className="fingerprint-img" />

          <p
            style={{
              minHeight: 48,
              color: statusType === "success" ? "green" : statusType === "error" ? "red" : "#fff",
              fontWeight: statusType === "info" ? "500" : "600",
            }}
          >
            {status}
          </p>

          {!enrolled ? (
            <button
              className="btn enroll"
              onClick={handleEnroll}
              disabled={loading}
              style={{ opacity: loading ? 0.7 : 1 }}
            >
              {getButtonText()}
            </button>
          ) : (
            <button className="btn success" onClick={() => navigate("/passport-emp", { state: { idNumber } })}>
              Generate Passport
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
