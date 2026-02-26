import { useState } from "react";
import axios from "axios";
import { X, ShieldAlert, AlertTriangle, FileText, CheckSquare, Clock, User, Flame, ArrowUpCircle, Briefcase, BadgeCheck } from "lucide-react";

const PermitModal = ({ asset, onClose }) => {
  const [formData, setFormData] = useState({
    issue_description: "",
    priority: "Medium",
    permit_type: "General", 
    valid_from: "",
    valid_to: "",
    
    // PERSONNEL DETAILS
    issuer_name: "",
    issuer_department: "",
    issuer_designation: "",
    receiver_name: "",
    receiver_department: "",

    // WORK CATEGORIES
    work_category: { hot_work: false, height_work: false, confined_space: false, electrical: false, excavation: false },
    // HAZARDS
    hazards: { flammable_gas: false, toxic_fumes: false, high_pressure: false, live_voltage: false, moving_parts: false, heavy_lift: false },
    // PRECAUTIONS
    precautions: { isolation: false, loto: false, area_barricaded: false, fire_extinguisher: false, standby_person: false },
    // PPE
    ppe: { helmet: true, safety_shoes: true, gloves: false, goggles: false, safety_harness: false, ear_protection: false, face_shield: false }
  });

  const toggleNested = (section, key) => {
    setFormData(prev => {
      const newState = { ...prev, [section]: { ...prev[section], [key]: !prev[section][key] } };
      if (section === 'work_category' && key === 'height_work') newState.ppe.safety_harness = !prev.work_category.height_work; 
      if (section === 'work_category' && key === 'hot_work') { newState.precautions.fire_extinguisher = !prev.work_category.hot_work; newState.ppe.face_shield = !prev.work_category.hot_work; }
      return newState;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        asset_id: asset.id,
        ...formData,
        permit_type: Object.keys(formData.work_category).filter(k => formData.work_category[k]).join(", ").toUpperCase() || "GENERAL",
        safety_required: { ...formData.ppe, ...formData.work_category } 
      };
      await axios.post("http://localhost:5000/api/permits/create", payload);
      alert("✅ Permit Request Created Successfully!");
      onClose();
    } catch (err) { alert("Error: " + (err.response?.data?.error || err.message)); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="bg-[#0f172a] border border-orange-500/30 w-full max-w-5xl rounded-2xl shadow-2xl relative flex flex-col max-h-[95vh]">
        
        {/* HEADER */}
        <div className="bg-orange-900/20 p-6 border-b border-orange-500/20 flex justify-between items-center shrink-0">
          <div><h2 className="text-2xl font-bold text-orange-500 flex items-center gap-2"><ShieldAlert /> PERMIT TO WORK (PTW)</h2><p className="text-orange-200/60 text-sm font-mono mt-1">ASSET: {asset.asset_tag} | {asset.name.toUpperCase()}</p></div>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={28}/></button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8 overflow-y-auto custom-scrollbar grow">
          
          {/* 1. PERSONNEL & AUTHORITY (NEW SECTION) */}
          <div className="bg-white/5 p-5 rounded-xl border border-white/5">
            <h3 className="text-white font-bold mb-4 flex items-center gap-2 text-sm"><BadgeCheck className="text-cyan-400"/> AUTHORIZATION & PERSONNEL</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              {/* ISSUER */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-cyan-400 tracking-widest uppercase">Permit Issuer (Authority)</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2"><input className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-sm" placeholder="Issuer Name" required value={formData.issuer_name} onChange={e => setFormData({...formData, issuer_name: e.target.value})} /></div>
                  <div><input className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-sm" placeholder="Designation (e.g. Supervisor)" required value={formData.issuer_designation} onChange={e => setFormData({...formData, issuer_designation: e.target.value})} /></div>
                  <div><input className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-sm" placeholder="Department" required value={formData.issuer_department} onChange={e => setFormData({...formData, issuer_department: e.target.value})} /></div>
                </div>
              </div>

              {/* RECEIVER */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-green-400 tracking-widest uppercase">Permit Receiver (Execution)</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2"><input className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-sm" placeholder="Receiver Name" required value={formData.receiver_name} onChange={e => setFormData({...formData, receiver_name: e.target.value})} /></div>
                  <div className="col-span-2"><input className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-sm" placeholder="Receiver Department" required value={formData.receiver_department} onChange={e => setFormData({...formData, receiver_department: e.target.value})} /></div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. JOB DESCRIPTION & TIME */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <label className="text-xs text-gray-500 font-bold block mb-1">DESCRIPTION OF WORK</label>
              <textarea className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white h-24 text-sm" required placeholder="Describe the fault and work to be done..." value={formData.issue_description} onChange={e => setFormData({...formData, issue_description: e.target.value})} />
            </div>
            <div className="space-y-4">
              <div><label className="text-xs text-gray-500 block mb-1">VALID FROM</label><input type="datetime-local" className="w-full bg-black/50 border border-white/10 rounded p-2 text-white text-sm" required value={formData.valid_from} onChange={e => setFormData({...formData, valid_from: e.target.value})} /></div>
              <div><label className="text-xs text-gray-500 block mb-1">VALID TO</label><input type="datetime-local" className="w-full bg-black/50 border border-white/10 rounded p-2 text-white text-sm" required value={formData.valid_to} onChange={e => setFormData({...formData, valid_to: e.target.value})} /></div>
              <div><label className="text-xs text-gray-500 block mb-1">PRIORITY</label><select className="w-full bg-black/50 border border-white/10 rounded p-2 text-white text-sm" value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value})}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></div>
            </div>
          </div>

          <hr className="border-white/10"/>

          {/* 3. NATURE OF WORK */}
          <div>
            <h3 className="text-white font-bold mb-4 flex items-center gap-2"><CheckSquare className="text-cyan-400"/> NATURE OF WORK</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              <ToggleBtn label="HOT WORK" icon={<Flame size={14}/>} active={formData.work_category.hot_work} onClick={() => toggleNested('work_category', 'hot_work')} color="red" />
              <ToggleBtn label="HEIGHT (>2m)" icon={<ArrowUpCircle size={14}/>} active={formData.work_category.height_work} onClick={() => toggleNested('work_category', 'height_work')} color="orange" />
              <ToggleBtn label="CONFINED SPACE" active={formData.work_category.confined_space} onClick={() => toggleNested('work_category', 'confined_space')} color="purple" />
              <ToggleBtn label="ELECTRICAL" active={formData.work_category.electrical} onClick={() => toggleNested('work_category', 'electrical')} color="yellow" />
              <ToggleBtn label="EXCAVATION" active={formData.work_category.excavation} onClick={() => toggleNested('work_category', 'excavation')} color="brown" />
            </div>
          </div>

          {/* 4. HAZARDS & CONTROLS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-red-900/10 border border-red-500/20 p-4 rounded-xl">
              <h3 className="text-red-400 font-bold text-sm mb-3 flex items-center gap-2"><AlertTriangle size={16}/> IDENTIFIED HAZARDS</h3>
              <div className="grid grid-cols-2 gap-2">
                {Object.keys(formData.hazards).map(k => (<label key={k} className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer"><input type="checkbox" className="accent-red-500" checked={formData.hazards[k]} onChange={() => toggleNested('hazards', k)} /><span className="uppercase text-xs">{k.replace(/_/g, " ")}</span></label>))}
              </div>
            </div>
            <div className="bg-green-900/10 border border-green-500/20 p-4 rounded-xl">
              <h3 className="text-green-400 font-bold text-sm mb-3 flex items-center gap-2"><ShieldAlert size={16}/> PRECAUTIONS</h3>
              <div className="grid grid-cols-2 gap-2">
                {Object.keys(formData.precautions).map(k => (<label key={k} className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer"><input type="checkbox" className="accent-green-500" checked={formData.precautions[k]} onChange={() => toggleNested('precautions', k)} /><span className="uppercase text-xs">{k.replace(/_/g, " ")}</span></label>))}
              </div>
            </div>
          </div>

          {/* 5. PPE */}
          <div className="bg-blue-900/10 border border-blue-500/20 p-4 rounded-xl">
            <h3 className="text-blue-400 font-bold text-sm mb-3">PERSONAL PROTECTIVE EQUIPMENT (PPE)</h3>
            <div className="flex flex-wrap gap-4">
              {Object.keys(formData.ppe).map(k => (<label key={k} className={`px-3 py-1 rounded border text-xs font-bold cursor-pointer uppercase transition-all ${formData.ppe[k] ? "bg-blue-500 text-white border-blue-500" : "bg-black/20 border-white/10 text-gray-500"}`}><input type="checkbox" className="hidden" checked={formData.ppe[k]} onChange={() => toggleNested('ppe', k)} />{k.replace(/_/g, " ")}</label>))}
            </div>
          </div>

        </form>

        <div className="p-6 border-t border-white/10 bg-black/40 flex justify-end gap-4 shrink-0">
          <button onClick={onClose} className="px-6 py-3 rounded-xl text-gray-400 hover:bg-white/5 font-bold">CANCEL</button>
          <button onClick={handleSubmit} className="px-8 py-3 rounded-xl bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white font-bold shadow-lg flex items-center gap-2"><FileText size={18}/> ISSUE PERMIT</button>
        </div>
      </div>
    </div>
  );
};

const ToggleBtn = ({ label, active, onClick, color, icon }) => {
  const colors = { red: "bg-red-500/20 border-red-500 text-red-400", orange: "bg-orange-500/20 border-orange-500 text-orange-400", yellow: "bg-yellow-500/20 border-yellow-500 text-yellow-400", purple: "bg-purple-500/20 border-purple-500 text-purple-400", brown: "bg-stone-500/20 border-stone-500 text-stone-400" };
  return (<button type="button" onClick={onClick} className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-2 text-center transition-all h-20 ${active ? colors[color] : "bg-black/20 border-white/5 text-gray-500 hover:bg-white/5"}`}>{icon}<span className="text-[10px] font-bold uppercase leading-tight">{label}</span></button>);
};

export default PermitModal;