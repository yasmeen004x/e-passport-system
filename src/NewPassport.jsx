// NewPassport.jsx
import React, { useEffect, useState } from "react";
import "./NewPassport.css";
import { useNavigate } from "react-router-dom";
import Header from "./Header";
import { BrowserProvider, Contract } from "ethers";//للاتصال بميتا ماسك + التعامل مع العقد الذكي
import { api } from "./api";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_BASE ||
  "http://localhost:5000";

const CONTRACT_ADDRESS = "0x4f0F6b00894e8069C56cb55C4A167966Ff6592e2";

const CONTRACT_ABI = [
  {
    inputs: [
      {
        components: [
          { internalType: "string", name: "fullName", type: "string" },
          { internalType: "string", name: "motherName", type: "string" },
          { internalType: "string", name: "idNumber", type: "string" },
          { internalType: "string", name: "passportNumber", type: "string" },
          { internalType: "string", name: "gender", type: "string" },
          { internalType: "string", name: "dateOfBirth", type: "string" },
          { internalType: "string", name: "placeOfBirth", type: "string" },
          { internalType: "string", name: "issueDate", type: "string" },
          { internalType: "string", name: "expiryDate", type: "string" },
          { internalType: "string", name: "fingerprintHash", type: "string" },
          { internalType: "uint256", name: "sensorId", type: "uint256" },
          { internalType: "string", name: "photoUrl", type: "string" },
          { internalType: "bool", name: "active", type: "bool" },
        ],
        internalType: "struct EPassportBNB.Passport",
        name: "p",
        type: "tuple",
      },
    ],
    name: "addPassport",//لإضافة جواز (تكتب على البلوك تشين)
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  { inputs: [], stateMutability: "nonpayable", type: "constructor" },
  {
    anonymous: false,
    inputs: [
      { indexed: false, internalType: "string", name: "idNumber", type: "string" },
      { indexed: false, internalType: "string", name: "passportNumber", type: "string" },
    ],
    name: "PassportAdded",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: false, internalType: "string", name: "idNumber", type: "string" },
      { indexed: false, internalType: "bool", name: "active", type: "bool" },
    ],
    name: "PassportStatusChanged",
    type: "event",
  },
  {
    inputs: [
      { internalType: "string", name: "_idNumber", type: "string" },
      { internalType: "bool", name: "_active", type: "bool" },
    ],
    name: "setActive",//لتفعيل/تعطيل
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "string", name: "_idNumber", type: "string" },
      { internalType: "string", name: "_dateOfBirth", type: "string" },
    ],
    name: "getPassport",//لجلب بيانات جواز (قراءة)
    outputs: [
      { internalType: "string", name: "fullName", type: "string" },
      { internalType: "string", name: "motherName", type: "string" },
      { internalType: "string", name: "passportNumber", type: "string" },
      { internalType: "string", name: "gender", type: "string" },
      { internalType: "string", name: "dateOfBirth", type: "string" },
      { internalType: "string", name: "placeOfBirth", type: "string" },
      { internalType: "string", name: "issueDate", type: "string" },
      { internalType: "string", name: "expiryDate", type: "string" },
      { internalType: "string", name: "fingerprintHash", type: "string" },
      { internalType: "uint256", name: "sensorId", type: "uint256" },
      { internalType: "string", name: "photoUrl", type: "string" },
      { internalType: "bool", name: "active", type: "bool" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "owner",
    outputs: [{ internalType: "address", name: "", type: "address" }],
    stateMutability: "view",
    type: "function",
  },
];//نستخدم ABI لتحديد واجهة التفاعل مع العقد، ونرسل struct مطابق لتعريف العقد

export default function NewPassport() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    idNumber: "",
    fullName: "",
    birthPlace: "",
    motherName: "",
    dob: "",
    gender: "",
    photo: null,//ملف الصورة نفسه (File object).
    photoName: "",//اسم الصورة للعرض للمستخدم
  });
const [autoFilled, setAutoFilled] = useState(false);//إذا true يعني البيانات جاءت من قاعدة البيانات تلقائيًا، لذلك تجمد الحقول (readOnly/disabled) حتى لا ينعدل عليها.

  const [loading, setLoading] = useState(false);//أثناء الإرسال
  const [txHash, setTxHash] = useState("");//رقم معاملة البلوك تشين (Transaction Hash).
  const [sensorId, setSensorId] = useState(101);//رقم جهاز/سنسور البصمة (قيمة ثابتة افتراضية 101)

  //السماح بالتمرير داخل الصفحة
useEffect(() => {
  document.body.style.overflowY = "auto";
  return () => {
    document.body.style.overflowY = "";
  };
}, []);


//تحديث الحقول
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === "radio" && !checked) return;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

useEffect(() => {
  const id = (formData.idNumber || "").trim();

  // إذا الرقم مش كامل/تم مسحه: امسحي بيانات السجل
  if (id.length !== 10) {
    setAutoFilled(false);
    setFormData((prev) => ({
      ...prev,
      fullName: "",
      birthPlace: "",
      motherName: "",
      dob: "",
      gender: "",
      photo: null,
      photoName: "",
    }));
    return;
  }

  const t = setTimeout(async () => {
    try {
      const res = await api.get(`/api/users/${id}`);
      const data = res.data;

      if (data?.fullName) {
        setFormData((prev) => ({
          ...prev,
          fullName: data.fullName || "",
          birthPlace: data.birthPlace || "",
          motherName: data.motherName || "",
          dob: (data.dob || "").slice(0, 10),
          gender: data.gender || "",
        }));
        setAutoFilled(true);
      } else {
        setAutoFilled(false);
      }
    } catch (e) {
      console.error(e);
      setAutoFilled(false);
    }
  }, 400);

  return () => clearTimeout(t);
}, [formData.idNumber]);



//إنشاء hash للبصمة
//تأخذ نص (string)
//تحوله bytes
//تعمل SHA-256
//وترجعه كـ hex string
  async function sha256Hex(text) {
    const enc = new TextEncoder();
    const buf = await crypto.subtle.digest("SHA-256", enc.encode(text));
    const bytes = Array.from(new Uint8Array(buf));
    return bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
  }
//الاتصال بميتا ماسك وإنشاء contract
  async function getSignerAndContract() {
    if (!window.ethereum) throw new Error("الرجاء تثبيت MetaMask أولاً");
    const provider = new BrowserProvider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    const signer = await provider.getSigner();
    const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
    return { contract };
  }
//حفظ بيانات بالسيرفر (DB)
async function createPassportInDB(payload) {
  try {
    await api.post("/api/passports", payload);
    return true;
  } catch (err) {
    console.warn(
      "DB create (POST /api/passports) not ok:",
      err?.response?.status,
      err?.response?.data || err?.message
    );
    return false;
  }
}

//رفع الصورة للسيرفر
 async function uploadPassportPhoto(idNumber, file) {
  const fd = new FormData();
  fd.append("photo", file);

  try {
    const res = await api.post(`/api/passports/${idNumber}/photo`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    const uploadedPhotoUrl = res.data?.photoUrl || "";
    if (!uploadedPhotoUrl) throw new Error("السيرفر لم يرجّع photoUrl");
    return uploadedPhotoUrl;
  } catch (err) {
    const txt = err?.response?.data?.error || JSON.stringify(err?.response?.data || "");
    throw new Error(`فشل رفع الصورة: ${txt || err.message}`);
  }
}

//إرسال الجواز (DB + Blockchain) ثم الانتقال للبصمة
  const handleSubmit = async (e) => {
    e.preventDefault();

    const required = ["fullName", "idNumber", "birthPlace", "motherName", "dob", "gender"];
    for (const k of required) {
      if (!formData[k] || formData[k].toString().trim() === "") {
        alert(`⚠️ الحقل ${k} فارغ`);
        return;
      }
    }

    if (!formData.photo) {
      alert("⚠️ اختاري صورة المواطن");
      return;
    }
//إنشاء بيانات تلقائية للجواز
    const passportNumber = `P${Date.now()}`;
    const issueDate = new Date().toISOString().slice(0, 10);
    const expiryDate = new Date(new Date().setFullYear(new Date().getFullYear() + 10))
      .toISOString()
      .slice(0, 10);
//إنشاء fingerprintHash
    const fingerprintHash = await sha256Hex(//الفكرة: بدل تخزين بصمة حقيقية، تخزّني “بصمة رقمية” (hash) مشتقة من بيانات أساسية
      `${formData.fullName}|${formData.idNumber}|${formData.dob}|${formData.motherName}`
    );

    setLoading(true);
    setTxHash("");
//تجهيز payload للسيرفر
    try {
      const createdBy = JSON.parse(localStorage.getItem("staff") || "null")?.staffCode || null;

      const dbPayload = {
        fullName: formData.fullName,
        motherName: formData.motherName,
        idNumber: formData.idNumber,
        passportNumber,
        gender: formData.gender,
        dateOfBirth: formData.dob,
        placeOfBirth: formData.birthPlace,
        issueDate,
        expiryDate,
        fingerprintHash,
        sensorId: Number(sensorId) || 0,
        photoUrl: "",
        active: true,
        createdBy,
        txHash: "",
      };
      await createPassportInDB(dbPayload);

      let uploadedPhotoUrl = "";
      try {//رفع الصورة وأخذ URL
        uploadedPhotoUrl = await uploadPassportPhoto(formData.idNumber, formData.photo);
      } catch (photoErr) {
        console.warn("Photo upload failed, continuing without photoUrl:", photoErr);
      }
//إرسال المعاملة للعقد الذكي
      const { contract } = await getSignerAndContract();

      const passportStruct = {//يرسل passportStruct المطابق لتعريف struct داخل العقد.
        fullName: formData.fullName,
        motherName: formData.motherName,
        idNumber: formData.idNumber,
        passportNumber,
        gender: formData.gender,
        dateOfBirth: formData.dob,
        placeOfBirth: formData.birthPlace,
        issueDate,
        expiryDate,
        fingerprintHash,
        sensorId: Number(sensorId) || 0,
        photoUrl: uploadedPhotoUrl || "",
        active: true,
      };

      const tx = await contract.addPassport(passportStruct);
      const receipt = await tx.wait();//ينتظر تأكيد المعاملة (Mining).
      const addedHash = receipt?.hash || tx?.hash || "";
      setTxHash(addedHash);

      navigate("/fingerprint", { state: { idNumber: formData.idNumber } });//ويرسل معها idNumber عبر state 
    } catch (err) {
      console.error(err);
      alert(err?.shortMessage || err?.reason || err?.message || "حدث خطأ أثناء إرسال المعاملة");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="new-passport-page">
      <Header />

      <div className="np-top-right">
<button
  className="np-logout-btn"
  onClick={() => {
    localStorage.removeItem("staff");
    localStorage.removeItem("officer"); // احتياط لو ضابط

    navigate("/civil-login", { replace: true });
  }}
>
  Logout
</button>



      </div>

      <div className="passport-form-container fade-in">
        <h2>New Passport</h2>

        <form onSubmit={handleSubmit} className="passport-form" autoComplete="off">
          {/* National ID */}
          <div className="field">
            <label className="field-label" htmlFor="idNumber">
              National ID Number
            </label>
            <input
              id="idNumber"
              type="text"
              name="idNumber"
              placeholder="Enter 10-digit ID"
              value={formData.idNumber}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, "");
                setFormData((prev) => ({ ...prev, idNumber: value }));
              }}
              required
              inputMode="numeric"
              pattern="\d{10}"
              maxLength="10"
              minLength="10"
              title="The ID number must be exactly 10 digits"
              autoComplete="off"
            />
          </div>

          {/* Full Name */}
          <div className="field">
            <label className="field-label" htmlFor="fullName">
              Full Name
            </label>
            <input
  id="fullName"
  type="text"
  name="fullName"
  placeholder="Full Name"
  value={formData.fullName}
  readOnly={autoFilled}
  onChange={(e) => {
    if (autoFilled) return; 
    const value = e.target.value.replace(/[^a-zA-Z\u0600-\u06FF\s]/g, "");
    setFormData((prev) => ({ ...prev, fullName: value }));
  }}
/>

          </div>

          {/* Place of Birth */}
          <div className="field">
            <label className="field-label" htmlFor="birthPlace">
              Place of Birth
            </label>
           <input
  id="birthPlace"
  type="text"
  name="birthPlace"
  placeholder="Place of Birth"
  value={formData.birthPlace}
  readOnly={autoFilled}
  onChange={(e) => {
    if (autoFilled) return;
    const value = e.target.value.replace(/[^a-zA-Z\u0600-\u06FF\s]/g, "");
    setFormData((prev) => ({ ...prev, birthPlace: value }));
  }}
  required
  autoComplete="off"
/>

          </div>

          {/* Mother's Name */}
          <div className="field">
            <label className="field-label" htmlFor="motherName">
              Mother's Name
            </label>
            <input
  id="motherName"
  type="text"
  name="motherName"
  placeholder="Mother's Name"
  value={formData.motherName}
  readOnly={autoFilled}
  onChange={(e) => {
    if (autoFilled) return;
    const value = e.target.value.replace(/[^a-zA-Z\u0600-\u06FF\s]/g, "");
    setFormData((prev) => ({ ...prev, motherName: value }));
  }}
  required
  autoComplete="off"
/>

          </div>

          {/* Date of Birth */}
          <div className="field">
            <label className="field-label" htmlFor="dob">
              Date of Birth
            </label>
            <input
  id="dob"
  type="date"
  name="dob"
  value={formData.dob}
  onChange={handleChange}
  disabled={autoFilled}
  required
/>

          </div>

        
        {/* Gender */}
<div className="field">
  <label className="field-label">Gender</label>

  <div className="gender-row gender-row--enhanced">
    <label className="gender-option">
      <input
        type="radio"
        name="gender"
        value="male"
        checked={formData.gender === "male"}
        onChange={handleChange}
        disabled={autoFilled}
        required
      />
      Male
    </label>

    <label className="gender-option">
      <input
        type="radio"
        name="gender"
        value="female"
        checked={formData.gender === "female"}
        onChange={handleChange}
        disabled={autoFilled}
        required
      />
      Female
    </label>
  </div>
</div>


          {/* Photo */}
          <div className="field">
            <label className="field-label">Personal Photo</label>

            <div className="file-upload-box file-upload-box--enhanced">
              <span className="file-visible-text">
                {formData.photoName ? `Selected: ${formData.photoName}` : "Choose an image file"}
              </span>

              <input
                type="file"
                accept="image/*"
                className="file-input"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setFormData((prev) => ({ ...prev, photo: file, photoName: file.name }));
                  } else {
                    setFormData((prev) => ({ ...prev, photo: null, photoName: "" }));
                  }
                }}
                required
              />
            </div>
          </div>

          <input type="hidden" name="sensorId" value={sensorId} readOnly />

          <button type="submit" disabled={loading}>
            {loading ? "Saving on blockchain & backend..." : "Next"}
          </button>
        </form>
      </div>
    </div>
  );
}
//http://localhost:5000/api/passports/2000885297