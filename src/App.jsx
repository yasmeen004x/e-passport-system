//App.jsx
import React, { useEffect, useState } from "react";//لتنفيذ كود عند تحميل الصفحة
//لتخزين بيانات المستخدم (الحساب، العقد…)
import "./App.css";
import planeLine from "./image/planeLine-removebg-preview.png";
import Header from "./Header";
import { BrowserProvider, Contract } from "ethers";//مكتبة للتعامل مع Ethereum
//يربط React مباشرة مع MetaMask
//يمثل العقد الذكي ككائن JavaScript

//بيانات العقد الذكي
const CONTRACT_ADDRESS = "0x9aBdC666C6886a571ab5EA5aA432aA7e82F38b0c";//عنوان العقد المنشور على البلوك تشين
const CONTRACT_ABI = [/* ABI نفسه كالعادة */];//وصف” دوال العقد

export default function App() {
  

  const [account, setAccount] = useState(null);//The wallet address (0x...) for the user.
  const [provider, setProvider] = useState(null);//بوابة القراءة من البلوك تشين (قراءة بيانات، جلب حسابات، إلخ)
  const [signer, setSigner] = useState(null);//The “signatory” represents the account that signs the transactions.
  const [contract, setContract] = useState(null);//كائن جاهز يمثّل العقد الذكي ويمكّنك تستدعي دواله

  // Connect Wallet (يظهر زرّه فقط هنا في الصفحة الرئيسية)(ربط MetaMask)
  const connectWallet = async () => {
    try {
      if (!window.ethereum) {//يتم حقنه في المتصفح عند وجود MetaMask
        alert("Please install MetaMask first");
        return;
      }
      //Create a Provider and Request Accounts
      const _provider = new BrowserProvider(window.ethereum);//Linking ethers with MetaMask
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });// open a MetaMask window and requests permission to access the accounts.
      const addr = accounts[0];//أول حساب يتم اختياره
      const _signer = await _provider.getSigner();//الموقّع للحساب (لإرسال معاملات لاحقًا)

      //Preserving values ​​in State
      //يخزنها حتى باقي الصفحة تعرف المستخدم “متصل”
      setProvider(_provider);
      setSigner(_signer);
      setAccount(addr);

      //إنشاء كائن العقد
      const _contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, _signer);
      setContract(_contract);

      console.log("Wallet connected:", addr);//يطبع عنوان المستخدم للتأكيد
    } catch (e) {
      console.error(e);//يعالج الأخطاء: رفض المستخدم، أو خطأ بالشبكة
      alert(e?.message || "Error connecting wallet");
    }
  };

  // اكتشاف اتصال سابق
  useEffect(() => {
    if (!window.ethereum) return;
    const _provider = new BrowserProvider(window.ethereum);
    _provider.listAccounts().then(async (accs) => {
      if (accs.length > 0) {
        const _signer = await _provider.getSigner();
        setProvider(_provider);
        setSigner(_signer);
        setAccount(accs[0].address);
        setContract(new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, _signer));
      }
    });
  }, []);

  return (
    <div className="page">
      
      <Header />

      {/* زر المحفظة أعلى يمين الصفحة الرئيسية فقط */}
      <button className="wallet-chip" onClick={connectWallet}>
        {account ? ` ${account.slice(0, 6)}...${account.slice(-4)}` : "Connect Wallet"}
      </button>

      {/* المحتوى الرئيسي */}
      <main className="content fade-in">
        <img src={planeLine} alt="Plane Line" className="plane-line" />
        <h1 className="title">Explore the Future of Travel</h1>

      
{/*عرض معلومات الاتصال*/}
        {contract && account && (
          <div style={{ marginTop: 20, color: "#333" }}>
            <p>Connected address: {account}</p>
          </div>
        )}
      </main>
    </div>
  );
}
{/*/fingerprint-login*/}