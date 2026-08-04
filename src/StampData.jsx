// StampData.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { BrowserProvider, Contract } from "ethers";
import Header from "./Header";
import "./StampData.css";
import { api } from "./api";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const CONTRACT_ADDRESS = "0x00b390cab5863af012558a6829d4066280b860c5";
const CONTRACT_ABI = [
  "function getAllMovements(uint256 idNumber) view returns (tuple(uint256 movementId,uint256 idNumber,(uint8 movementType,string country,string borderPoint,string stampNumber,string stampDate,string passportNumber,string officerStaffCode) core,uint256 recordedAt,address recordedBy)[])",
];

export default function StampData() {
  const navigate = useNavigate();
  const location = useLocation();
  const { idNumber, from, lastMovement } = location.state || {};

  const [lastStamp, setLastStamp] = useState(null);
  const [loading, setLoading] = useState(true);
const stampTitle = from === "USER" ? "LAST MOVEMENT" : "STAMPED";

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  useEffect(() => {
    const load = async () => {
      try {
        if (!idNumber) {
          setLastStamp(null);
          return;
        }

        const isBlockchainOnlyHost = window.location.hostname.endsWith("user.e-passport.me");

        // ✅ blockchain-only: اعرضي اللي جاي من الصفحة السابقة فوراً
        if (isBlockchainOnlyHost && lastMovement) {
          setLastStamp({
            country: lastMovement.country,
            movementType: lastMovement.movementType,
            stampDate: lastMovement.stampDate,
            stampNumber: lastMovement.stampNumber,
            borderPoint: lastMovement.borderPoint,
            createdAt: lastMovement.recordedAt
              ? new Date(lastMovement.recordedAt * 1000).toISOString()
              : null,
          });
          return;
        }

        // ✅ blockchain-only: إذا ما في lastMovement اقرأي من العقد (بدون MetaMask popup)
        if (isBlockchainOnlyHost) {
          const RPC_URL = import.meta.env.VITE_RPC_URL; // حطيه بالـ .env
          let provider;

          if (window.ethereum) {
            // قراءة فقط بدون طلب accounts => ما في popup
            provider = new BrowserProvider(window.ethereum);
          } else if (RPC_URL) {
            // fallback بدون ميتاماسك نهائياً
            const { JsonRpcProvider } = await import("ethers");
            provider = new JsonRpcProvider(RPC_URL);
          } else {
            throw new Error("No provider available (MetaMask missing and VITE_RPC_URL not set)");
          }

          const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
          const list = await contract.getAllMovements(BigInt(idNumber));

          if (list && list.length > 0) {
            const m = list[list.length - 1];
            setLastStamp({
              country: m.core.country,
              movementType: Number(m.core.movementType) === 0 ? "ENTRY" : "EXIT",
              stampDate: m.core.stampDate,
              stampNumber: m.core.stampNumber,
              borderPoint: m.core.borderPoint,
              createdAt: new Date(Number(m.recordedAt) * 1000).toISOString(),
            });
          } else {
            setLastStamp(null);
          }
          return;
        }

        // ✅ لوكال: Backend
        // ✅ لوكال: Backend
/*const res = await api.get(`/api/passports/${idNumber}/movements`);
const data = res.data;
setLastStamp(Array.isArray(data) && data.length > 0 ? data[0] : null);

        if (!res.ok) throw new Error(data?.error || "Failed to load movements");

        setLastStamp(Array.isArray(data) && data.length > 0 ? data[0] : null);*/
        // ✅ لوكال: Backend
try {
  const { data } = await api.get(
    `/api/passports/${encodeURIComponent(idNumber)}/movements`
  );

  if (Array.isArray(data) && data.length > 0) {
    setLastStamp(data[0]); // إذا الأحدث أول
    // إذا طلع قديم بدل جديد: بدّليها لـ data[data.length - 1]
  } else {
    setLastStamp(null);
  }

  return; // مهم عشان ما يكمل تحت
} catch (e) {
  console.error("Failed to load movements:", e?.response?.data || e);
  setLastStamp(null);
  return;
}

      } catch (e) {
        console.error(e);
        setLastStamp(null);
      } finally {
        setLoading(false);
      }
    };

    setLoading(true);
    load();
  }, [idNumber, lastMovement]);

  return (
    <div className="sd-scope">
      <div className={`sd-page ${from === "STAFF" ? "sd-from-staff" : ""}`}>
        
        <Header />

        <main className="sd-content sd-fade-in">
          <div className="sd-card">
            <h2>Stamp Details</h2>

            {loading ? (
              <p className="sd-muted">Loading stamp...</p>
            ) : lastStamp ? (
              <div className="sd-row">
                <div className="sd-info">
                  <p><strong>Country:</strong> {lastStamp.country}</p>
                  <p><strong>Direction:</strong> {lastStamp.movementType}</p>
                  <p><strong>Date:</strong> {formatDate(lastStamp.stampDate || lastStamp.createdAt)}</p>
                  <p><strong>Stamp Number:</strong> {lastStamp.stampNumber}</p>
                  <p><strong>Border Point:</strong> {lastStamp.borderPoint}</p>
                </div>

                {/* ✅ Stamp Shape (white, small, right) */}
                <div className="sd-stamp" aria-hidden="true">
                  <div className="sd-stamp-inner">
<div className="sd-stamp-title">
  {stampTitle === "LAST MOVEMENT" ? (
    <>
      LAST<br />MOVEMENT
    </>
  ) : (
    "STAMPED"
  )}
</div>



                    {/*<div className="sd-stamp-sub">{lastStamp.movementType}</div>*/}
                  </div>
                </div>
              </div>
            ) : (
              <p className="sd-muted">No stamp data available.</p>
            )}

            <div className="sd-actions">
              <button
                className="sd-back-btn"
                type="button"
                onClick={() => {
                  if (from === "USER") navigate(-1);
                  else navigate("/fingerprint-login");
                }}
              >
                {from === "USER" ? "Back to Passport" : "Go Home"}
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
