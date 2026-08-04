// CivilLogin.jsx
import React, { useState } from "react";
import "./CivilLogin.css";
import Header from "./Header";
import { useNavigate } from "react-router-dom";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { api } from "./api";
//تحديد عنوان السيرفر
//const API_BASE_URL = import.meta.env.VITE_API_URL || "http://10.77.254.7:5000";


export default function CivilLogin() {
  const navigate = useNavigate();

  const [staffCode, setStaffCode] = useState("");//رقم/كود الموظف (مثل CIV-1001)
  const [password, setPassword] = useState("");//كلمة المرور
  const [showPassword, setShowPassword] = useState(false);//يتحكم إن كانت كلمة المرور تظهر نص عادي أو نجوم
  const [loading, setLoading] = useState(false);//أثناء إرسال الطلب للسيرفر لتعطيل الزر وتغيير النص.
  const [error, setError] = useState("");//رسالة خطأ تظهر للمستخدم

  console.log("staff localStorage =", localStorage.getItem("staff"));

  //عند الضغط على Login
 const handleSubmit = async (e) => {
  e.preventDefault();
  setError("");

  if (!staffCode.trim() || !password) {
    setError("الرجاء إدخال رقم الموظف وكلمة السر");
    return;
  }

  setLoading(true);

  try {
    const res = await api.post("/api/auth/staff-login", {
      staffCode: staffCode.trim(),
      password,
    });

    // res.data = { message, employee }
    localStorage.setItem("staff", JSON.stringify(res.data.employee));
    await api.get("/api/auth/me");

    console.log("Saved staff:", res.data.employee);

    navigate("/newpassport");
  } catch (err) {
    console.error("Login error:", err);

    // axios error message from backend
    const msg =
      err?.response?.data?.error ||
      (err?.response?.status === 401 ? "بيانات الدخول غير صحيحة" : null) ||
      "حدث خطأ في الاتصال بالسيرفر";

    setError(msg);
  } finally {
    setLoading(false);
  }
};


  return (
    <div className="cl-scope">
      <div className="civil-login-page">
        <Header />

        <div className="civil-login-container">
          <div className="civil-login-illustration">
            <img src="/ahwal.png" alt="Civil registry illustration" />
          </div>

          <div className="civil-login-box fade-slide">
            <h2 className="civil-title">Civil Registry Portal</h2>
            <p className="civil-subtitle">Staff Login</p>

            <form onSubmit={handleSubmit} autoComplete="new-password">
              <div className="input-group">
                <label htmlFor="staffCode">Staff Code</label>
                <input
                  id="staffCode"
                  name="staffCode"
                  type="text"
                  placeholder="Enter your staff code (CIV-1001)"
                  value={staffCode}
                  onChange={(e) => setStaffCode(e.target.value)}//هذا يسمى Controlled Component
                  className="civil-input"
                  autoComplete="new-password"
                />
              </div>

              <div className="input-group">
                <label htmlFor="password">Password</label>

                <div className="password-wrapper">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="civil-input password-input"
                    autoComplete="new-password"
                  />

                  <button
                    type="button"
                    className="toggle-password"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
              </div>

              {error && <p className="error-text">{error}</p>}

              <button className="civil-login-btn" type="submit" disabled={loading}>
                {loading ? "Logging in..." : "Login"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
