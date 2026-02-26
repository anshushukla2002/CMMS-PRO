import { useState, useEffect } from "react";
import axios from "axios";
// 1. ADDED: useLocation import for dashboard navigation
import { useLocation } from "react-router-dom"; 
import { CheckCircle2, XCircle, User, FileText, Clock, AlertTriangle, X, Shield, Lock, Flame, Activity, ArrowRight, CheckSquare, Printer, Square, Zap, Box, Settings, FlaskConical, AlertOctagon, HardHat, ShieldCheck, Database, Briefcase, Trash2, Search, Undo2 } from "lucide-react";

// --- CRASH-PROOF DATA PARSER ---
const safeParse = (data) => {
    try {
        if (!data) return [];
        if (Array.isArray(data)) return data; 
        if (typeof data === 'object') return []; 
        const parsed = JSON.parse(data);
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
};

const getCurrentDateTime = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
};

// --- PRINT COMPONENT (PRESERVED EXACTLY AS IS) ---
const PrintModal = ({ permit, onClose, asset }) => {
    const nature = safeParse(permit.nature_of_work);
    const hazards = safeParse(permit.hazards);
    const controls = safeParse(permit.controls);
    const ppe = safeParse(permit.ppe);

    const highRiskKeywords = ["Hot Work", "Excavation", "Height Work", "Lifting", "Chemical Handling", "Confined Space"];
    const isHighRisk = hazards.length > 0 || nature.some(n => highRiskKeywords.includes(n));

    const issuerDate = new Date(permit.created_at).toLocaleString();
    const hasStarted = permit.status === 'IN PROGRESS' || permit.status === 'COMPLETED';
    const receiverDate = hasStarted ? new Date(permit.valid_from).toLocaleString() : "";

    let safetyOfficerName = "";
    let safetyOfficerDate = "";
    if (permit.remarks) {
        const lines = permit.remarks.split('\n');
        const approvalLine = lines.slice().reverse().find(line => line.includes(': APPROVED'));
        if (approvalLine) {
            try {
                const dateEnd = approvalLine.indexOf(']');
                if (dateEnd > 1) {
                    safetyOfficerDate = approvalLine.substring(1, dateEnd);
                    const userStart = dateEnd + 2; 
                    const userEnd = approvalLine.indexOf(':', userStart);
                    if (userEnd > userStart) safetyOfficerName = approvalLine.substring(userStart, userEnd);
                }
            } catch (e) { console.error("Error parsing safety log", e); }
        }
    }

    const CheckBox = ({ label, isChecked }) => (
        <div className="flex items-center gap-1 text-[10px] whitespace-nowrap">
            <div className={`w-3 h-3 border border-black flex items-center justify-center text-[10px] ${isChecked ? 'bg-black text-white' : 'bg-white'}`}>
                {isChecked ? '✓' : ''}
            </div>
            <span className="leading-none">{label}</span>
        </div>
    );

    return (
      <div className="fixed inset-0 z-[9999] bg-black/80 flex justify-center items-start p-4 backdrop-blur-sm overflow-y-auto">
          <div className="fixed top-4 right-4 flex gap-3 no-print z-50">
              <button onClick={() => window.print()} className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded font-bold shadow-lg flex items-center gap-2"><Printer size={18}/> PRINT FORM</button>
              <button onClick={onClose} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded font-bold shadow-lg">CLOSE</button>
          </div>

          <div className={`bg-white text-black w-[210mm] min-h-[297mm] p-[10mm] shadow-2xl print-sheet border border-black origin-top scale-100 mb-10 font-arial`}>
              <div className={`text-center mb-4 relative py-2 ${isHighRisk ? 'border-t-4 border-b-4 border-double border-red-600' : 'border-b-2 border-black'}`}>
                  <h1 className="font-bold text-xl uppercase tracking-wider">HL Agro Products Pvt. Ltd.</h1>
                  <h2 className={`font-bold text-lg underline uppercase mt-1 ${isHighRisk ? 'text-red-600' : 'text-black'}`}>{isHighRisk ? "RED PERMIT - HIGH RISK WORK" : "GENERAL WORK PERMIT"}</h2>
                  <div className="absolute top-2 right-0 text-[10px] border border-black px-2 py-1">NO: <strong>{permit.id}</strong></div>
              </div>

              <div className="border border-black p-1 mb-2">
                  <h3 className="font-bold text-xs mb-1 bg-gray-200 px-1 border-b border-black -mx-1 -mt-1">1. Nature of Work (Tick)</h3>
                  <div className="grid grid-cols-4 gap-y-1 p-1">
                      <CheckBox label="Hot Work" isChecked={nature.includes("Hot Work")} /><CheckBox label="Confined Space" isChecked={nature.includes("Confined Space")} /><CheckBox label="Height (>2m)" isChecked={nature.includes("Height Work")} /><CheckBox label="Electrical (HT/LT)" isChecked={nature.includes("Electrical Work")} />
                      <CheckBox label="Excavation" isChecked={nature.includes("Excavation")} /><CheckBox label="Lifting" isChecked={nature.includes("Lifting")} /><CheckBox label="Chemical Handling" isChecked={nature.includes("Chemical Handling")} /><CheckBox label="Mechanical" isChecked={nature.includes("Mechanical Work")} />
                  </div>
              </div>

              <div className="border border-black mb-2 text-[10px]">
                  <div className="bg-gray-200 font-bold p-1 border-b border-black">2. Permit & Work Information</div>
                  <div className="grid grid-cols-[60px_1fr_60px_1fr] border-b border-black"><div className="p-1 border-r border-black font-bold">Date:</div><div className="p-1 border-r border-black">{new Date(permit.created_at).toLocaleDateString()}</div><div className="p-1 border-r border-black font-bold">Time:</div><div className="p-1">{new Date(permit.created_at).toLocaleTimeString()}</div></div>
                  <div className="grid grid-cols-[60px_1fr] border-b border-black"><div className="p-1 border-r border-black font-bold">Dept:</div><div className="p-1">{permit.receiver_department}</div></div>
                  <div className="grid grid-cols-[60px_1fr] border-b border-black"><div className="p-1 border-r border-black font-bold">Location:</div><div className="p-1 font-bold">{asset.name} ({asset.tag})</div></div>
                  <div className="grid grid-cols-[60px_1fr]"><div className="p-1 border-r border-black font-bold">Job Desc:</div><div className="p-1 font-bold h-8 overflow-hidden">{permit.description}</div></div>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-2 text-[10px]">
                  <div>
                      <div className="border border-black mb-2"><div className="bg-gray-200 font-bold p-1 border-b border-black">3A. Operation Pre-work</div><div className="p-1 space-y-1"><div className="flex justify-between border-b border-dotted border-gray-400"><span>Area Cleaned</span><span>Yes / No</span></div><div className="flex justify-between border-b border-dotted border-gray-400"><span>Barricading</span><span>Yes / No</span></div><div className="flex justify-between"><span>LOTO Applied</span><span>{controls.includes("LOTO Applied") ? "YES" : "NO"}</span></div></div></div>
                      <div className="border border-black"><div className="bg-gray-200 font-bold p-1 border-b border-black">4. Electrical Clearance</div><div className="p-1 space-y-1"><div className="flex justify-between border-b border-dotted border-gray-400"><span>Power Isolated</span><span>Yes / No</span></div><div className="flex justify-between"><span>LOTO Verified</span><span>Yes / No</span></div></div></div>
                  </div>
                  <div className="border border-black"><div className={`font-bold p-1 border-b border-black ${isHighRisk ? 'bg-red-100 text-red-700' : 'bg-gray-200'}`}>{isHighRisk ? "⚠️ IDENTIFIED HAZARDS (Critical)" : "5. Identified Hazards"}</div><div className="p-1 grid grid-cols-2 gap-1">{hazards.length > 0 ? hazards.map(h => <CheckBox key={h} label={h} isChecked={true} />) : <span>None Selected</span>}</div></div>
              </div>

              <div className="border border-black mb-2 text-[10px]">
                  <div className="bg-gray-200 font-bold p-1 border-b border-black">6. Authorization & Approval</div>
                  <div className="grid grid-cols-[1fr_1fr_1fr_1fr] text-center font-bold border-b border-black"><div className="p-1 border-r border-black">Role</div><div className="p-1 border-r border-black">Name</div><div className="p-1 border-r border-black">Sign</div><div className="p-1">Date/Time</div></div>
                  <div className="grid grid-cols-[1fr_1fr_1fr_1fr] border-b border-black h-8 align-middle"><div className="p-1 border-r border-black text-left flex items-center">Permit Issuer</div><div className="p-1 border-r border-black flex items-center justify-center">{permit.issued_by}</div><div className="p-1 border-r border-black"></div><div className="p-1 flex items-center justify-center font-mono text-[9px]">{issuerDate}</div></div>
                  <div className="grid grid-cols-[1fr_1fr_1fr_1fr] border-b border-black h-8"><div className="p-1 border-r border-black text-left flex items-center">Dept Head (High Risk)</div><div className="p-1 border-r border-black"></div><div className="p-1 border-r border-black"></div><div className="p-1"></div></div>
                  <div className="grid grid-cols-[1fr_1fr_1fr_1fr] border-b border-black h-8"><div className="p-1 border-r border-black text-left flex items-center">Permit Receiver</div><div className="p-1 border-r border-black flex items-center justify-center">{permit.receiver_name}</div><div className="p-1 border-r border-black"></div><div className="p-1 flex items-center justify-center font-mono text-[9px]">{receiverDate}</div></div>
                  <div className="grid grid-cols-[1fr_1fr_1fr_1fr] h-8"><div className="p-1 border-r border-black text-left flex items-center">Safety Officer</div><div className="p-1 border-r border-black flex items-center justify-center font-bold text-[9px]">{safetyOfficerName}</div><div className="p-1 border-r border-black"></div><div className="p-1 flex items-center justify-center font-mono text-[9px]">{safetyOfficerDate}</div></div>
              </div>

              <div className="border border-black mb-2 text-[10px]">
                  <div className="bg-gray-200 font-bold p-1 border-b border-black">7A. PPE Compliance Checklist</div>
                  <div className="p-1 grid grid-cols-4 gap-2"><CheckBox label="Helmet" isChecked={ppe.includes("Helmet")} /><CheckBox label="Safety Shoes" isChecked={ppe.includes("Safety Shoes")} /><CheckBox label="Hand Gloves" isChecked={ppe.includes("Gloves")} /><CheckBox label="Safety Goggles" isChecked={ppe.includes("Goggles")} /><CheckBox label="Full Body Harness" isChecked={ppe.includes("Safety Harness")} /><CheckBox label="Face Shield" isChecked={ppe.includes("Face Shield")} /><CheckBox label="Ear Plug/Muff" isChecked={ppe.includes("Ear Protection")} /><CheckBox label="Respirator" isChecked={ppe.includes("Respirator")} /></div>
              </div>

              <div className="border border-black mb-2 text-[10px]">
                  <div className="bg-gray-200 font-bold p-1 border-b border-black">8. Validity of Permit</div>
                  <div className="grid grid-cols-2"><div className="p-1 border-r border-black"><strong>Valid From:</strong> {new Date(permit.valid_from).toLocaleString()}</div><div className="p-1"><strong>Valid To:</strong> {new Date(permit.valid_to).toLocaleString()}</div></div>
              </div>

              <div className="border border-black mb-2 text-[10px]">
                  <div className="p-2 flex items-center justify-center gap-4 bg-gray-50">
                      <span className="font-bold text-[11px] uppercase tracking-tight text-red-700">Work Completed At:</span>
                      <span className="font-mono text-xs border-b border-black min-w-[220px] text-center font-bold">
                          {permit.work_completed_at ? new Date(permit.work_completed_at).toLocaleString() : "_______________________"}
                      </span>
                  </div>
              </div>

              <div className="border border-black text-[10px] mt-auto">
                  <div className="bg-gray-200 font-bold p-1 border-b border-black">9. Job Completion & Closure</div>
                  <div className="grid grid-cols-3 text-center h-16"><div className="p-1 border-r border-black pt-8">Returned By (Receiver)</div><div className="p-1 border-r border-black pt-8">Verified By (Issuer)</div><div className="p-1 pt-8">HSE Dept Closure</div></div>
              </div>
          </div>
          <style>{` @media print { body * { visibility: hidden; } .print-sheet, .print-sheet * { visibility: visible; } .print-sheet { position: absolute; left: 0; top: 0; margin: 0; padding: 0; width: 100%; height: 100%; box-shadow: none; border: none; transform: scale(1) !important; } .no-print { display: none !important; } } `}</style>
      </div>
    );
};

const Permits = () => {
  // 2. ADDED: Location hook for dashboard navigation
  const location = useLocation();
  const [permits, setPermits] = useState([]);
  const [assetsList, setAssetsList] = useState([]); 
  const [filter, setFilter] = useState("OPEN"); 
  const [selectedPermit, setSelectedPermit] = useState(null);
  const [search, setSearch] = useState("");
  const [remarkPrompt, setRemarkPrompt] = useState(null);
  const [remarkText, setRemarkText] = useState("");
  const [printData, setPrintData] = useState(null);

  const [user] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("user")) || { permissions: {} }; } 
    catch (e) { return { permissions: {} }; }
  });
  const isSuper = user.role === 'SuperAdmin';
  const perms = user.permissions || {};
  const canRequest = isSuper || perms.perm_request_permit;
  const canApproveSafety = isSuper || perms.perm_approve_safety; 
  const canStartWork = isSuper || perms.perm_start_work;

  const [permitForm, setPermitForm] = useState({ 
    asset_id: "", description: "", receiver_name: "", receiver_department: "", priority: "Medium", 
    valid_from: getCurrentDateTime(), valid_to: "", nature_of_work: [], hazards: [], controls: [], ppe: [] 
  });
  const [isPermitModalOpen, setPermitModalOpen] = useState(false);
  const [deptList] = useState(["Electrical", "Mechanical", "Instrumentation", "Safety", "Production", "Civil"]);
  const [otherPPE, setOtherPPE] = useState("");
  const [showOtherPPE, setShowOtherPPE] = useState(false);

  useEffect(() => { fetchPermits(); fetchAssets(); }, []);
  const getAuth = () => ({ headers: { Authorization: `Bearer ${sessionStorage.getItem("token")}` } });

  // 3. ADDED: Effect to auto-open permit from Dashboard click
  useEffect(() => {
      // Logic: If dashboard sends a 'searchTag', find that permit and open it
      if (location.state?.searchTag && permits.length > 0) {
          const target = permits.find(p => p.tag_number === location.state.searchTag);
          if (target) {
              setSelectedPermit(target);
              // Also optionally switch filter to ALL so the user sees it in the list
              setFilter("ALL"); 
          }
      }
  }, [location.state, permits]);

  const fetchPermits = async () => {
    try { 
        const res = await axios.get("/api/permits/all", getAuth());
        if (Array.isArray(res.data)) setPermits(res.data);
    } catch (err) { console.error("Permit Fetch Error:", err); }
  };

  const fetchAssets = async () => {
      try {
          const res = await axios.get("/api/assets", getAuth());
          if (Array.isArray(res.data)) setAssetsList(res.data); else setAssetsList([]);
      } catch (err) { console.error("Asset Fetch Error:", err); setAssetsList([]); }
  };

  const getAssetInfo = (permit) => {
      if (!permit) return { tag: "", name: "" };
      if (permit.tag_number && permit.asset_name) return { tag: permit.tag_number, name: permit.asset_name };
      const found = assetsList.find(a => a.id === permit.asset_id);
      if (found) return { tag: found.tag_number, name: found.name };
      return { tag: "N/A", name: "Unknown Asset" };
  };

  const formatTime = (dateStr) => {
      if (!dateStr) return "--/-- --:--";
      return new Date(dateStr).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  const handleUpdateStatus = async (id, status, remark) => {
    try {
        await axios.put("/api/permits/status/" + id, { status, remark }, getAuth());
        setRemarkPrompt(null); setRemarkText(""); setSelectedPermit(null); fetchPermits();
    } catch (err) { alert(err.response?.data?.error || "Update Failed"); }
  };

  const handleDeletePermit = async (e, id) => {
      if(e) e.stopPropagation();
      const isCallBack = selectedPermit?.status === 'OPEN' && user.username === selectedPermit?.issued_by;
      
      const msg = isCallBack 
        ? "⚠️ WITHDRAW PERMIT REQUEST?\n\nThis will remove the permit request. This action cannot be undone."
        : "⚠️ ARE YOU SURE?\n\nThis will delete this permit from the view.";
        
      if (!window.confirm(msg)) return;
      
      try {
          await axios.delete(`/api/permits/${id}`, getAuth());
          setSelectedPermit(null); fetchPermits();
      } catch (err) { alert("Action Failed: " + (err.response?.data?.error || "Server Error")); }
  };

  const handlePrintClick = (e, permit) => {
      if(e) e.stopPropagation();
      setPrintData(permit); 
  };

  const handleTogglePermitArray = (field, value) => { 
      setPermitForm(prev => { 
          const arr = prev[field] || []; 
          return { ...prev, [field]: arr.includes(value) ? arr.filter(i => i !== value) : [...arr, value] }; 
      }); 
  };
  
  const handleIssuePermit = async (e) => { 
      e.preventDefault(); 
      if (!permitForm.asset_id) return alert("Please Select an Asset");
      if (!permitForm.receiver_department) return alert("Select Receiver Dept."); 
      let finalPPE = [...permitForm.ppe]; 
      if(showOtherPPE && otherPPE.trim()) finalPPE.push(otherPPE.trim()); 
      try { 
          await axios.post("/api/permits", permitForm, getAuth()); 
          setPermitModalOpen(false); fetchPermits(); alert("Permit Requested Successfully"); 
      } catch (err) { alert("Failed: " + err.response?.data?.error); } 
  };

  const CheckOption = ({ label, field, colorClass, icon: Icon }) => {
      const isSelected = permitForm[field]?.includes(label); 
      const styles = {
          cyan: isSelected ? "bg-cyan-900/40 border-cyan-500 text-cyan-400" : "bg-[#0f0f0f] border-white/10 text-gray-400",
          red: isSelected ? "bg-red-900/40 border-red-500 text-red-400" : "bg-[#0f0f0f] border-white/10 text-gray-400",
          green: isSelected ? "bg-green-900/40 border-green-500 text-green-400" : "bg-[#0f0f0f] border-white/10 text-gray-400",
          blue: isSelected ? "bg-blue-900/40 border-blue-500 text-blue-400" : "bg-[#0f0f0f] border-white/10 text-gray-400",
      };
      return (
          <div onClick={() => handleTogglePermitArray(field, label)} className={`cursor-pointer flex items-center gap-3 p-3 rounded-lg border transition-all ${styles[colorClass] || styles.cyan} hover:border-white/30`}>{isSelected ? <CheckSquare size={18} className="shrink-0"/> : <Square size={18} className="shrink-0 opacity-20"/>}<div className="flex items-center gap-2">{Icon && <Icon size={16}/>}<span className="text-xs font-bold uppercase tracking-wide">{label}</span></div></div>
      );
  };

  const renderTags = (jsonStr, colorClass) => {
    const tags = safeParse(jsonStr);
    if (!tags.length) return <span className="text-gray-600 text-xs italic">None</span>;
    const styles = { red: "bg-red-500/10 text-red-400 border-red-500/30", green: "bg-green-500/10 text-green-400 border-green-500/30", blue: "bg-blue-500/10 text-blue-400 border-blue-500/30", yellow: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30" };
    return <div className="flex flex-wrap gap-2">{tags.map((t,i) => (<span key={i} className={`text-[10px] px-2 py-1 rounded border font-bold ${styles[colorClass]}`}>{t}</span>))}</div>;
  };

  const filteredPermits = permits.filter(p => { if (filter === 'ALL') return true; return p.status === filter; }).filter(p => p.description.toLowerCase().includes(search.toLowerCase()) || p.tag_number?.toLowerCase().includes(search.toLowerCase()) || p.id.toString().includes(search));

  return (
    <div className="p-4 md:p-8 max-w-[1800px] mx-auto space-y-6 pb-24">
      {printData && <PrintModal permit={printData} asset={getAssetInfo(printData)} onClose={() => setPrintData(null)} />}

      {isPermitModalOpen && (
        <div className="fixed inset-0 bg-black/90 z-[9999] flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto">
            <div className="bg-[#121212] w-full max-w-5xl rounded-xl border border-orange-500/30 shadow-2xl my-auto animate-in zoom-in-95">
                <div className="bg-gradient-to-r from-[#1a1a1a] to-[#0f0f0f] p-6 border-b border-orange-500/30 flex justify-between items-start rounded-t-xl"><div><div className="flex items-center gap-3 text-orange-500 mb-1"><Shield size={24} className="fill-current"/><h2 className="text-2xl font-bold tracking-tight">PERMIT TO WORK (PTW)</h2></div><div className="text-xs text-gray-400 font-mono tracking-wider">NEW SAFETY CLEARANCE REQUEST</div></div><button onClick={() => setPermitModalOpen(false)} className="text-gray-500 hover:text-white"><X size={28}/></button></div>
                <form onSubmit={handleIssuePermit} className="p-8 space-y-8">
                    <div className="bg-black/30 p-4 rounded-xl border border-white/10"><label className="text-xs font-bold text-cyan-400 uppercase mb-2 block flex items-center gap-2"><Database size={14}/> SELECT ASSET FOR PERMIT *</label><select className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white text-sm font-bold focus:border-cyan-500 outline-none" value={permitForm.asset_id} onChange={e => setPermitForm({ ...permitForm, asset_id: e.target.value })} required><option value="" className="text-gray-500">-- Choose Asset from Database --</option>{Array.isArray(assetsList) && assetsList.map(asset => (<option key={asset.id} value={asset.id}>{asset.tag_number} - {asset.name}</option>))}</select></div>
                    <div className="grid grid-cols-2 gap-4 bg-white/5 p-4 rounded-xl border border-white/10"><div><label className="text-xs font-bold text-gray-500 uppercase block mb-1">Issuer Name (You)</label><div className="bg-black/30 p-3 rounded-lg border border-white/10 text-white font-bold flex items-center gap-2"><User size={14} className="text-gray-400"/> {user.full_name || user.username}</div></div><div><label className="text-xs font-bold text-gray-500 uppercase block mb-1">Issuer Department</label><div className="bg-black/30 p-3 rounded-lg border border-white/10 text-white font-bold flex items-center gap-2"><Briefcase size={14} className="text-gray-400"/> {user.department || "General"}</div></div></div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8"><div className="space-y-4"><div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Receiver Department *</label><select className="w-full bg-[#0a0a0a] border border-orange-500/50 rounded-lg p-3 text-white text-sm font-bold focus:border-orange-400 outline-none" required value={permitForm.receiver_department} onChange={e => setPermitForm({...permitForm, receiver_department: e.target.value})}><option value="" className="text-gray-500">Select Department...</option>{deptList.map(d => <option key={d} value={d}>{d}</option>)}</select></div><div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Description of Work</label><textarea className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-4 text-white text-sm focus:border-orange-500 outline-none h-32 resize-none" placeholder="What work needs to be done?" required value={permitForm.description} onChange={e => setPermitForm({...permitForm, description: e.target.value})}></textarea></div><div className="grid grid-cols-2 gap-4"><div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Receiver Name</label><input className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white text-sm focus:border-orange-500 outline-none" required value={permitForm.receiver_name} onChange={e => setPermitForm({...permitForm, receiver_name: e.target.value})}/></div><div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Priority</label><select className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white text-sm focus:border-orange-500 outline-none" value={permitForm.priority} onChange={e => setPermitForm({...permitForm, priority: e.target.value})}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></div></div></div><div className="bg-[#1a1a1a] p-6 rounded-xl border border-white/5 space-y-4"><h3 className="text-orange-400 font-bold text-sm flex items-center gap-2"><Clock size={16}/> PERMIT VALIDITY</h3><div><label className="text-xs text-gray-500 mb-1 block">VALID FROM</label><input type="datetime-local" className="w-full bg-[#0a0a0a] border border-white/10 rounded p-2 text-white text-sm focus:border-orange-500 cursor-pointer" required value={permitForm.valid_from} onChange={e => setPermitForm({...permitForm, valid_from: e.target.value})} onClick={(e) => e.target.showPicker && e.target.showPicker()}/></div><div><label className="text-xs text-gray-500 mb-1 block">VALID TO</label><input type="datetime-local" className="w-full bg-[#0a0a0a] border border-white/10 rounded p-2 text-white text-sm focus:border-orange-500 cursor-pointer" required value={permitForm.valid_to} onChange={e => setPermitForm({...permitForm, valid_to: e.target.value})} onClick={(e) => e.target.showPicker && e.target.showPicker()}/></div></div></div>
                    <div><h3 className="text-sm font-bold text-cyan-400 mb-3 flex items-center gap-2"><CheckSquare size={16}/> NATURE OF WORK</h3><div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[{label: "Hot Work", icon: Flame}, {label: "Height Work", icon: ArrowRight}, {label: "Confined Space", icon: Box}, {label: "Electrical Work", icon: Zap}, {label: "Excavation", icon: AlertOctagon}, {label: "Lifting", icon: ArrowRight}, {label: "Chemical Handling", icon: FlaskConical}, {label: "Mechanical Work", icon: Settings}].map(item => (<CheckOption key={item.label} field="nature_of_work" label={item.label} colorClass="cyan" icon={item.icon} />))}</div></div><div className="grid grid-cols-1 lg:grid-cols-2 gap-8"><div className="bg-red-900/5 border border-red-500/20 p-6 rounded-xl"><h3 className="text-red-400 font-bold text-sm mb-4 flex items-center gap-2"><AlertTriangle size={16}/> IDENTIFIED HAZARDS</h3><div className="grid grid-cols-2 gap-2">{["Flammable Gas", "Toxic Fumes", "High Pressure", "Live Voltage", "Moving Parts", "Heavy Lift", "Heat Stress", "Fall Hazard"].map(item => (<CheckOption key={item} field="hazards" label={item} colorClass="red" />))}</div></div><div className="bg-green-900/5 border border-green-500/20 p-6 rounded-xl"><h3 className="text-green-400 font-bold text-sm mb-4 flex items-center gap-2"><Lock size={16}/> CONTROLS & ISOLATION</h3><div className="grid grid-cols-2 gap-2">{["Isolation", "LOTO Applied", "Area Barricaded", "Fire Extinguisher", "Standby Person", "Gas Test", "Ventilation", "Permit Displayed"].map(item => (<CheckOption key={item} field="controls" label={item} colorClass="green" />))}</div></div></div><div className="bg-blue-900/5 border border-blue-500/20 p-6 rounded-xl"><h3 className="text-blue-400 font-bold text-sm mb-4 flex items-center gap-2"><HardHat size={16}/> REQUIRED PPE</h3><div className="flex flex-wrap gap-2 mb-3">{["Helmet", "Safety Shoes", "Gloves", "Goggles", "Safety Harness", "Ear Protection", "Face Shield", "Respirator"].map(item => (<div key={item} onClick={() => handleTogglePermitArray('ppe', item)} className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold border transition-all ${permitForm.ppe.includes(item) ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-900/50' : 'bg-[#0a0a0a] text-gray-400 border-white/10 hover:border-white/30'}`}>{item}</div>))}</div><div className="flex items-center gap-2 mt-2"><div onClick={() => setShowOtherPPE(!showOtherPPE)} className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold border transition-all ${showOtherPPE ? 'bg-blue-600 text-white border-blue-500' : 'bg-[#0a0a0a] text-gray-400 border-white/10 hover:border-white/30'}`}>OTHER</div>{showOtherPPE && (<input className="bg-[#0a0a0a] border border-blue-500/50 text-white text-xs p-2 rounded-lg outline-none w-48 animate-in fade-in" placeholder="Specify Other PPE..." value={otherPPE} onChange={e => setOtherPPE(e.target.value)} autoFocus />)}</div></div><div className="flex justify-end gap-4 pt-6 border-t border-white/10"><button type="button" onClick={() => setPermitModalOpen(false)} className="px-6 py-3 rounded-lg font-bold text-gray-400 hover:text-white hover:bg-white/5 transition-all">CANCEL</button><button className="px-8 py-3 rounded-lg font-bold text-white bg-gradient-to-r from-orange-600 to-red-600 shadow-lg hover:opacity-90 flex items-center gap-2"><FileText size={18}/> REQUEST PERMIT</button></div>
                </form>
            </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div><h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3"><ShieldCheck size={32} className="text-cyan-500" /> WORK PERMITS</h1><p className="text-gray-400 mt-1">Manage safety clearances and print active permits.</p></div>
        {canRequest && (<button type="button" onClick={() => setPermitModalOpen(true)} className="bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-cyan-900/20 transition-all flex items-center gap-2"><FileText size={18}/> NEW PERMIT REQUEST</button>)}
      </div>
      <div className="flex flex-col md:flex-row gap-4 justify-between"><div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">{['OPEN', 'APPROVED', 'IN PROGRESS', 'COMPLETED', 'REJECTED', 'ALL'].map(status => (<button key={status} onClick={() => setFilter(status)} className={`px-5 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${filter === status ? 'bg-white text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.1)]' : 'bg-white/5 text-gray-400 border-white/10 hover:border-white/30'}`}>{status}</button>))}</div><div className="relative"><Search className="absolute left-3 top-2.5 text-gray-500" size={16}/><input className="bg-[#121212] border border-white/10 rounded-lg py-2 pl-9 pr-4 text-sm text-white focus:border-cyan-500 outline-none w-full md:w-64" placeholder="Search Permits..." value={search} onChange={e => setSearch(e.target.value)} /></div></div>
      {filter === 'ALL' ? (
        <div className="bg-[#121212] border border-white/10 rounded-2xl overflow-hidden shadow-2xl animate-in fade-in"><table className="w-full text-left border-collapse"><thead className="bg-[#1a1a1a] text-xs font-bold text-gray-500 uppercase border-b border-white/10"><tr><th className="p-4 w-16">ID</th><th className="p-4 w-32">Status</th><th className="p-4">Description</th><th className="p-4">Asset Info</th><th className="p-4">Validity</th><th className="p-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-white/5 text-sm text-gray-300">{filteredPermits.map(permit => { const asset = getAssetInfo(permit); return (<tr key={permit.id} onClick={() => setSelectedPermit(permit)} className="hover:bg-white/5 cursor-pointer transition-colors group"><td className="p-4 font-mono text-gray-500 group-hover:text-white">#{permit.id}</td><td className="p-4"><span className={`px-2 py-1 rounded text-[10px] font-black border uppercase ${permit.status === 'OPEN' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30' : permit.status === 'APPROVED' ? 'bg-blue-500/10 text-blue-500 border-blue-500/30' : permit.status === 'COMPLETED' ? 'bg-green-500/10 text-green-500 border-green-500/30' : 'bg-red-500/10 text-red-500 border-red-500/30'}`}>{permit.status}</span></td><td className="p-4 font-bold text-white truncate max-w-[200px]">{permit.description}</td><td className="p-4"><div className="text-cyan-400 font-bold font-mono text-xs">{asset.tag}</div><div className="text-[10px] text-gray-400">{asset.name}</div></td><td className="p-4 text-[10px] text-gray-400"><div><span className="text-gray-500">From:</span> {formatTime(permit.valid_from)}</div><div><span className="text-gray-500">To:</span> {formatTime(permit.valid_to)}</div></td><td className="p-4 flex justify-end gap-2" onClick={e => e.stopPropagation()}><button onClick={(e) => handlePrintClick(e, permit)} className="px-3 py-1.5 bg-cyan-900/20 text-cyan-400 border border-cyan-500/30 rounded-lg hover:bg-cyan-900/40 text-xs font-bold">PRINT</button>{isSuper && <button onClick={(e) => handleDeletePermit(e, permit.id)} className="p-2 hover:bg-red-500/20 text-red-500 rounded-lg"><Trash2 size={16}/></button>}</td></tr>)})}</tbody></table></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in">{filteredPermits.map(permit => { const asset = getAssetInfo(permit); return (<div key={permit.id} onClick={() => setSelectedPermit(permit)} className="bg-[#121212] border border-white/10 hover:border-cyan-500/50 p-5 rounded-2xl cursor-pointer transition-all hover:bg-[#1a1a1a] group relative">{isSuper && (<button onClick={(e) => handleDeletePermit(e, permit.id)} className="absolute top-3 left-3 bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white p-2 rounded-lg z-20 transition-all border border-red-500/20" title="Delete Permit"><Trash2 size={14} /></button>)}<button onClick={(e) => handlePrintClick(e, permit)} className="absolute top-3 right-3 bg-cyan-600 hover:bg-cyan-500 text-white px-3 py-1.5 rounded-lg shadow-lg z-20 flex items-center gap-2 border border-cyan-400/30 transition-all hover:scale-105" title="Print Permit"><Printer size={16} /> <span className="text-[10px] font-bold">PRINT</span></button><div className="flex items-start gap-3 mb-3 pr-20 pl-10"><div className={`px-3 py-1 rounded-lg text-[10px] font-black border ${permit.status === 'OPEN' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30' : permit.status === 'APPROVED' ? 'bg-blue-500/10 text-blue-500 border-blue-500/30' : permit.status === 'COMPLETED' ? 'bg-green-500/10 text-green-500 border-green-500/30' : 'bg-red-500/10 text-red-500 border-red-500/30'}`}>{permit.status}</div><span className="text-xs text-gray-500 font-mono mt-0.5">#{permit.id}</span></div><div className="mb-3 bg-white/5 p-2 rounded-lg border border-white/5"><div className="flex justify-between items-center"><div className="text-cyan-400 font-bold text-sm font-mono">{asset.tag}</div><div className="text-xs text-gray-400 truncate max-w-[150px]">{asset.name}</div></div></div><h3 className="text-white font-bold mb-3 truncate text-lg">{permit.description}</h3><div className="flex items-center justify-between text-[10px] text-gray-500 border-t border-white/10 pt-3"><div className="flex flex-col"><span className="text-gray-600 uppercase font-bold text-[9px]">Valid From</span><span className="text-gray-300">{formatTime(permit.valid_from)}</span></div><ArrowRight size={12} className="text-gray-700"/><div className="flex flex-col text-right"><span className="text-gray-600 uppercase font-bold text-[9px]">Valid To</span><span className="text-gray-300">{formatTime(permit.valid_to)}</span></div></div></div>)})}</div>
      )}
      {selectedPermit && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm" onClick={() => setSelectedPermit(null)}><div className="bg-[#121212] w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-white/10 shadow-2xl flex flex-col animate-in zoom-in-95" onClick={e => e.stopPropagation()}><div className="p-6 border-b border-white/10 flex justify-between items-start bg-[#181818]"><div><div className="flex items-center gap-3 mb-2"><h2 className="text-2xl font-black text-white">Work Permit #{selectedPermit.id}</h2><div className={`px-3 py-1 rounded text-[10px] font-bold border ${selectedPermit.status === 'OPEN' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30' : selectedPermit.status === 'APPROVED' ? 'bg-blue-500/10 text-blue-500 border-blue-500/30' : 'text-gray-400 border-gray-700'}`}>{selectedPermit.status}</div></div><p className="text-gray-400 text-sm">{selectedPermit.description}</p></div><div className="flex gap-2"><button onClick={(e) => handlePrintClick(e, selectedPermit)} className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl shadow-lg border border-cyan-500/30 transition-all flex items-center gap-2 font-bold"><Printer size={18} /> PRINT</button><button onClick={() => setSelectedPermit(null)} className="p-2 hover:bg-white/10 text-gray-400 rounded-lg transition-colors"><X size={24}/></button></div></div><div className="p-6 space-y-8"><div className="bg-white/5 p-4 rounded-xl border border-white/5"><div className="grid grid-cols-3 gap-4 mb-4"><div><label className="text-xs text-gray-500 font-bold mb-1 block">Type</label><div className="text-white text-sm font-bold">{selectedPermit.type || "General"}</div></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Asset Tag</label><div className="text-cyan-400 text-sm font-bold font-mono">{getAssetInfo(selectedPermit).tag}</div></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Asset Name</label><div className="text-white text-sm font-bold">{getAssetInfo(selectedPermit).name}</div></div></div><div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10"><div><label className="text-xs text-gray-500 font-bold mb-1 block">Date</label><div className="text-white text-sm font-mono">{new Date(selectedPermit.created_at).toLocaleDateString()}</div></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Issuer Dept</label><div className="text-orange-400 text-sm font-bold uppercase">{selectedPermit.issuer_department || "N/A"}</div></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Receiver Dept</label><div className="text-blue-400 text-sm font-bold uppercase">{selectedPermit.receiver_department || "N/A"}</div></div></div></div><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><div><h3 className="text-red-400 font-bold text-sm flex items-center gap-2 mb-3"><Flame size={16}/> IDENTIFIED HAZARDS</h3>{renderTags(selectedPermit.hazards, 'red')}</div><div><h3 className="text-green-400 font-bold text-sm flex items-center gap-2 mb-3"><Lock size={16}/> CONTROLS & ISOLATION</h3>{renderTags(selectedPermit.controls, 'green')}</div><div><h3 className="text-blue-400 font-bold text-sm flex items-center gap-2 mb-3"><Shield size={16}/> REQUIRED PPE</h3>{renderTags(selectedPermit.ppe, 'blue')}</div><div><h3 className="text-yellow-400 font-bold text-sm flex items-center gap-2 mb-3"><Activity size={16}/> NATURE OF WORK</h3>{renderTags(selectedPermit.nature_of_work, 'yellow')}</div></div><div className="pt-6 border-t border-white/10 flex justify-between items-center">{isSuper ? (<button onClick={(e) => handleDeletePermit(e, selectedPermit.id)} className="px-4 py-2 bg-red-500/10 text-red-500 border border-red-500/20 rounded-lg font-bold text-xs hover:bg-red-600 hover:text-white transition-all flex items-center gap-2"><Trash2 size={16}/> DELETE PERMIT</button>) : <div></div>}{selectedPermit.status !== 'COMPLETED' && selectedPermit.status !== 'REJECTED' && (<div className="">{remarkPrompt ? (<div className="bg-white/5 p-4 rounded-xl border border-white/10 animate-in fade-in slide-in-from-bottom-2"><label className="text-xs text-gray-400 font-bold mb-2 block">Add a Remark / Reason</label><input autoFocus value={remarkText} onChange={e => setRemarkText(e.target.value)} className="w-full bg-black border border-white/20 rounded-lg p-3 text-white text-sm mb-3 outline-none focus:border-cyan-500" placeholder="Reason..."/><div className="flex gap-3 justify-end"><button onClick={() => setRemarkPrompt(null)} className="px-4 py-2 text-xs font-bold text-gray-400 hover:text-white">Cancel</button><button onClick={() => handleUpdateStatus(selectedPermit.id, remarkPrompt, remarkText)} className="px-6 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-bold text-xs shadow-lg">CONFIRM {remarkPrompt}</button></div></div>) : (<div className="flex flex-wrap gap-4 justify-end">
                  
                  {/* --- CALL BACK BUTTON (WITHDRAW) --- */}
                  {selectedPermit.status === 'OPEN' && user.username === selectedPermit.issued_by && (
                      <button onClick={(e) => handleDeletePermit(e, selectedPermit.id)} className="px-6 py-3 rounded-xl bg-orange-600/20 text-orange-500 border border-orange-600/30 hover:bg-orange-600/30 font-bold text-sm flex items-center gap-2 transition-all">
                          <Undo2 size={18}/> CALL BACK
                      </button>
                  )}

                  {selectedPermit.status === 'OPEN' && canApproveSafety && (<><button onClick={() => setRemarkPrompt('REJECTED')} className="px-6 py-3 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 font-bold text-sm flex items-center gap-2"><XCircle size={18}/> REJECT</button><button onClick={() => setRemarkPrompt('APPROVED')} className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-900/20 flex items-center gap-2"><CheckCircle2 size={18}/> GRANT SAFETY CLEARANCE</button></>)}{selectedPermit.status === 'APPROVED' && canStartWork && (isSuper || user.department === selectedPermit.receiver_department) && (<button onClick={() => setRemarkPrompt('IN PROGRESS')} className="px-6 py-3 rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold text-sm shadow-lg shadow-green-900/20 flex items-center gap-2"><CheckSquare size={18}/> START WORK</button>)}{selectedPermit.status === 'IN PROGRESS' && canStartWork && (isSuper || user.department === selectedPermit.receiver_department) && (<button onClick={() => setRemarkPrompt('COMPLETED')} className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm shadow-lg shadow-purple-900/20 flex items-center gap-2"><CheckSquare size={18}/> COMPLETE JOB</button>)}</div>)}</div>)}</div></div></div></div>)}
    </div>
  );
};

export default Permits;