// PassportData.jsx
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./PassportData.css";
import Header from "./Header";
import { api } from "./api";
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_BASE ||
  "http://localhost:5000";

export default function PassportData() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialPassport = location.state?.passport;
//البيانات المرسلة من الصفحة السابقة
const [passport, setPassport] = useState(initialPassport);

//لتحديد حالة القرار إذا تم الموافقة أو الرفض
  const [decisionMade, setDecisionMade] = useState(null); // null | "access" | "deny"
  //رابط صورة صاحب الجواز.
  const [photoUrl, setPhotoUrl] = useState("");

useEffect(() => {
  const id = passport?.idNumber;
  if (!id) return;

  api
    .get(`/api/passports/${encodeURIComponent(id)}/photo`)
    .then(({ data }) => {
      const clean = (data.photoUrl || "").toString().replace(/\s+/g, "");
      setPhotoUrl(clean);
    })
    .catch(() => setPhotoUrl(""));
}, [passport?.idNumber]);


  if (!passport) {
    return (
      <p style={{ textAlign: "center", marginTop: 50 }}>
         No passport data provided
      </p>
    );
  }

  const fmt = (v) => {
    if (!v) return "-";
    const d = new Date(v);
    return isNaN(d) ? "-" : d.toLocaleDateString("en-GB");
  };

  const placeOfBirth = passport.placeOfBirth ?? passport.birthPlace ?? "-";
  const dateOfBirth = passport.dateOfBirth ?? passport.dob ?? null;
// ✅ 1) Send decision to backend so it gets saved in DB
const sendDecision = async (status) => {
  const id = passport?.idNumber;
  if (!id) return;

const decidedBy =
  JSON.parse(localStorage.getItem("officer") || "null")?.staffCode;


  if (!decidedBy) {
    alert("انتهت الجلسة. سجلي دخول من جديد.");
    navigate("/border-login");
    return;
  }

  try {
    await api.patch(`/api/passports/${encodeURIComponent(id)}/decision`, {
      status,
      decidedBy,
    });

    setDecisionMade(status === "APPROVED" ? "access" : "deny");
  } catch (e) {
    const msg =
      e?.response?.data?.error ||
      (e?.response?.status === 401 ? "Unauthorized" : null) ||
      "Server unreachable";

    alert(msg);

    if (e?.response?.status === 401) {
      navigate("/border-login");
    }
  }
};



  const imgSrc = photoUrl ? `${photoUrl}?v=${Date.now()}` : "";


  return (
    <div className="pd-scope">
      <div className="passport-page">
        <Header />

        <main className="passport-content pd-fade-in">
          <div className="content-wrapper">
            <div className="card-with-message">
              {decisionMade && (
                <div className={`decision-message ${decisionMade}`}>
                  {decisionMade === "access"
                    ? " Passport Approved"
                    : " Passport Rejected"}
                </div>
              )}

              <div className="passport-card passport-emp-style">
                <div className="passport-emp-content">
                  <div className="passport-emp-text">
                    <h2 className="passport-emp-title">Passport Data</h2>

                    <p>
                      <b>Full Name:</b> {passport.fullName ?? "-"}
                    </p>
                    <p>
                      <b>National ID:</b> {passport.idNumber ?? "-"}
                    </p>
                    <p>
                      <b>Place of Birth:</b> {placeOfBirth}
                    </p>
                    <p>
                      <b>Mother’s Name:</b> {passport.motherName ?? "-"}
                    </p>
                    <p>
                      <b>Date of Birth:</b> {fmt(dateOfBirth)}
                    </p>
                    <p>
                      <b>Gender:</b> {passport.gender ?? "-"}
                    </p>
                    <p>
                      <b>Passport Number:</b> {passport.passportNumber ?? "-"}
                    </p>
                    <p>
                      <b>Issue Date:</b> {fmt(passport.issueDate)}
                    </p>
                    <p>
                      <b>Expiry Date:</b> {fmt(passport.expiryDate)}
                    </p>

                    {!decisionMade && (
                      <div className="decision-buttons">
  <button
  type="button"
  className="access-button"
  onClick={() => sendDecision("APPROVED")}
>
  Access
</button>

<button
  type="button"
  className="deny-button"
  onClick={() => sendDecision("REJECTED")}
>
  Deny
</button>



                      </div>
                    )}

                    {decisionMade === "access" && (
                      <div className="back-wrapper">
                        <button
                          type="button"
                          className="go-stamp-button"
                          onClick={() =>
                            navigate("/stamp-form", {
                              state: {
                                idNumber: passport.idNumber,
                                passportNumber: passport.passportNumber || null,
                              },
                            })
                          }
                        >
                          Stamp Passport
                        </button>
                      </div>
                    )}

                    {decisionMade === "deny" && (
                      <div className="back-wrapper">
                        <button
                          type="button"
                          className="back-button go-home-btn"

                          onClick={() => navigate("/fingerprint-login")}
                        >
                          Go Home
                        </button>
                      </div>
                    )}
                  </div>

                  {imgSrc && (
                    <div className="passport-emp-photo">
                      <img
                        src={imgSrc}
                        alt="passport owner"
                        className="passport-emp-img"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
