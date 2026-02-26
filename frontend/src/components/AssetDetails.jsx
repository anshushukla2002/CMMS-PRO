import { useState } from "react";
import axios from "axios";
import { ArrowLeft, MapPin, Tag, Cpu, Zap, Layers, Wrench, Save, X, Plus, Trash2, ShieldAlert } from "lucide-react";
import PermitModal from "./PermitModal"; // <--- IMPORT THE MODAL

const AssetDetails = ({ asset: initialAsset, onBack }) => {
  const [asset, setAsset] = useState(initialAsset);
  const [isEditing, setIsEditing] = useState(false);
  const [showPermitModal, setShowPermitModal] = useState(false); // <--- MODAL STATE
  
  // Edit States
  const [formData, setFormData] = useState({ ...initialAsset });
  const [newTask, setNewTask] = useState("");

  if (!asset) return null;

  // --- HANDLERS ---
  const handleSave = async () => {
    try {
      if (formData.pm_frequency_days && parseInt(formData.pm_frequency_days) < 1) {
        alert("Frequency must be a positive number.");
        return;
      }
      const res = await axios.put(`http://localhost:5000/api/assets/update/${asset.id}`, formData);
      setAsset(res.data.asset);
      setIsEditing(false);
      alert("✅ Asset Updated Successfully!");
    } catch (err) {
      alert("Error updating: " + (err.response?.data?.error || err.message));
    }
  };

  const addTask = () => { if (newTask) { setFormData({ ...formData, pm_tasks: [...(formData.pm_tasks || []), newTask] }); setNewTask(""); }};
  const removeTask = (idx) => { setFormData({ ...formData, pm_tasks: formData.pm_tasks.filter((_, i) => i !== idx) }); };

  return (
    <div className="p-8 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <button onClick={onBack} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors group">
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" /> BACK TO LIST
        </button>
        <div className="flex gap-3">
          {/* NEW PERMIT BUTTON */}
          {!isEditing && (
            <button onClick={() => setShowPermitModal(true)} className="flex items-center gap-2 px-4 py-2 bg-orange-600/20 text-orange-400 border border-orange-500/30 rounded-lg hover:bg-orange-600/30 transition-all shadow-[0_0_15px_rgba(234,88,12,0.15)]">
              <ShieldAlert size={18}/> ISSUE PERMIT
            </button>
          )}

          {isEditing ? (
            <div className="flex gap-2">
              <button onClick={() => setIsEditing(false)} className="flex items-center gap-2 px-4 py-2 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20"><X size={18}/> CANCEL</button>
              <button onClick={handleSave} className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg shadow-lg shadow-green-500/20"><Save size={18}/> SAVE CHANGES</button>
            </div>
          ) : (
            <button onClick={() => { setFormData(asset); setIsEditing(true); }} className="flex items-center gap-2 px-4 py-2 bg-cyan-600/20 text-cyan-400 border border-cyan-500/30 rounded-lg hover:bg-cyan-600/30">
              <Wrench size={18}/> EDIT ASSET
            </button>
          )}
        </div>
      </div>

      {/* IDENTITY CARD */}
      <div className="bg-black/40 border border-white/10 rounded-2xl p-8 mb-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10"><Cpu size={120} className="text-cyan-500"/></div>
        <div className="relative z-10">
          {isEditing ? (
            <div className="space-y-4 max-w-xl">
              <input className="text-4xl font-bold bg-black/50 border border-white/20 rounded p-2 text-white w-full" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <div className="flex gap-4">
                <input className="bg-black/50 border border-white/20 rounded p-2 text-white text-sm" value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} />
                <input className="bg-black/50 border border-white/20 rounded p-2 text-white text-sm" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} />
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-2">
                <span className="px-3 py-1 bg-cyan-900/30 border border-cyan-500/30 text-cyan-400 rounded text-xs font-mono tracking-wider">{asset.asset_tag}</span>
                <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded text-xs font-bold tracking-wider">{asset.status.toUpperCase()}</span>
              </div>
              <h1 className="text-4xl font-bold text-white mb-2">{asset.name}</h1>
              <div className="flex items-center gap-6 text-gray-400 text-sm mt-4">
                <span className="flex items-center gap-2"><Layers size={16}/> {asset.department} / {asset.category}</span>
                <span className="flex items-center gap-2"><MapPin size={16}/> {asset.location} {asset.section && `> ${asset.section}`} {asset.sub_section && `> ${asset.sub_section}`}</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* TECH SPECS */}
        <div className="lg:col-span-2 bg-[#0f172a]/50 border border-white/10 rounded-2xl p-6">
          <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2 border-b border-white/5 pb-4"><Zap className="text-yellow-400" size={20} /> TECHNICAL SPECIFICATIONS</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {asset.model && (
               <div className="bg-white/5 p-4 rounded-xl border border-white/5 hover:border-cyan-500/30 transition-colors">
                  <span className="text-xs text-cyan-400/80 font-mono block mb-1 uppercase">MAKE / MODEL</span>
                  <span className="text-white font-medium">{asset.model}</span>
               </div>
            )}
            {Object.entries(asset.specifications || {}).map(([key, value]) => (
              <div key={key} className="bg-white/5 p-4 rounded-xl border border-white/5 hover:border-cyan-500/30 transition-colors">
                <span className="text-xs text-cyan-400/80 font-mono block mb-1 uppercase">{key}</span>
                <span className="text-white font-medium">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* MAINTENANCE PLAN */}
        <div className="bg-[#0f172a]/50 border border-white/10 rounded-2xl p-6 h-full">
          <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2 border-b border-white/5 pb-4"><Wrench className="text-cyan-400" size={20} /> MAINTENANCE PLAN</h3>
          
          <div className="mb-6 bg-cyan-900/10 border border-cyan-500/20 p-4 rounded-xl flex items-center justify-between">
            <span className="text-cyan-400 text-sm font-bold">FREQUENCY (DAYS)</span>
            {isEditing ? (
              <input type="number" min="1" className="bg-black/50 border border-cyan-500/50 rounded w-20 text-center text-white font-mono" value={formData.pm_frequency_days || ""} onChange={e => {const val = parseInt(e.target.value); if (val < 0) return; setFormData({...formData, pm_frequency_days: e.target.value});}} />
            ) : (
              <span className="text-white font-mono">{asset.pm_frequency_days ? `${asset.pm_frequency_days} Days` : "Not Scheduled"}</span>
            )}
          </div>

          <h4 className="text-xs text-gray-500 font-bold tracking-widest mb-4 uppercase">Checklist Tasks</h4>
          <div className="space-y-3">
            {(formData.pm_tasks || []).map((task, i) => (
              <div key={i} className="flex justify-between items-start gap-3 text-sm text-gray-300 group">
                <div className="flex gap-2 items-center"><div className="mt-1 w-1.5 h-1.5 rounded-full bg-cyan-400"/><span>{task}</span></div>
                {isEditing && <button onClick={() => removeTask(i)} className="text-red-400 hover:text-red-300"><Trash2 size={14}/></button>}
              </div>
            ))}
            {isEditing && (
              <div className="flex gap-2 mt-4">
                <input className="bg-black/50 border border-white/10 rounded p-2 text-white text-sm flex-1" placeholder="New Task..." value={newTask} onChange={e => setNewTask(e.target.value)} onKeyDown={e => e.key === 'Enter' && addTask()} />
                <button onClick={addTask} className="bg-cyan-600 text-white p-2 rounded"><Plus size={16}/></button>
              </div>
            )}
            {!isEditing && (!asset.pm_tasks || asset.pm_tasks.length === 0) && <p className="text-gray-500 italic text-sm">No tasks defined.</p>}
          </div>
        </div>
      </div>

      {/* --- SHOW PERMIT MODAL --- */}
      {showPermitModal && <PermitModal asset={asset} onClose={() => setShowPermitModal(false)} />}
    </div>
  );
};
export default AssetDetails;