import { useState } from "react";
import axios from "axios";
import { User, Shield, Key, Save, AlertTriangle, Lock } from "lucide-react";

const Settings = () => {
  const [currentUser] = useState(JSON.parse(localStorage.getItem("user")) || {});
  
  // Added oldPassword to state
  const [passData, setPassData] = useState({ 
    oldPassword: "", 
    newPassword: "", 
    confirmPassword: "" 
  });
  
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    // Frontend Validations
    if (!passData.oldPassword) {
      setError("Please enter your current password.");
      return;
    }
    if (passData.newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (passData.newPassword !== passData.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      // Sending oldPassword for verification
      await axios.post("/api/auth/change-password", {
        username: currentUser.username,
        oldPassword: passData.oldPassword,
        newPassword: passData.newPassword
      });
      
      setMessage("✅ Password Changed Successfully!");
      setPassData({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      // Handle backend errors (e.g., "Incorrect current password")
      setError(err.response?.data?.error || "Error changing password. Try again.");
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto animate-in fade-in">
      <h1 className="text-3xl font-bold text-white mb-8 flex items-center gap-3">
        <Shield className="text-cyan-400" /> SYSTEM SETTINGS
      </h1>

      {/* PROFILE CARD */}
      <div className="bg-black/40 border border-white/10 rounded-2xl p-6 mb-8 flex items-center gap-6">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-600 to-blue-600 flex items-center justify-center shadow-lg">
          <User size={40} className="text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">{currentUser.full_name}</h2>
          <div className="flex gap-3 mt-2">
            <span className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wider border ${currentUser.role === 'SuperAdmin' ? 'bg-red-500/20 text-red-400 border-red-500' : 'bg-cyan-500/20 text-cyan-400 border-cyan-500'}`}>
              {currentUser.role}
            </span>
            <span className="px-3 py-1 rounded bg-white/10 text-xs font-bold uppercase tracking-wider text-gray-400">
              {currentUser.username}
            </span>
          </div>
        </div>
      </div>

      {/* PASSWORD CHANGE FORM */}
      <div className="bg-black/40 border border-white/10 rounded-2xl p-8">
        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <Key className="text-yellow-400" /> SECURITY UPDATE
        </h3>
        
        <form onSubmit={handleChangePassword} className="max-w-md space-y-5">
          
          {/* OLD PASSWORD INPUT */}
          <div>
            <label className="text-xs text-gray-400 font-bold block mb-1">CURRENT PASSWORD</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-500" />
              <input 
                type="password" 
                placeholder="Enter current password"
                className="w-full bg-black/50 border border-white/10 rounded-xl py-3 pl-10 text-white focus:border-yellow-400 transition-colors outline-none"
                value={passData.oldPassword}
                onChange={e => setPassData({...passData, oldPassword: e.target.value})}
              />
            </div>
          </div>

          <hr className="border-white/10 my-4"/>

          {/* NEW PASSWORD INPUTS */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 font-bold block mb-1">NEW PASSWORD</label>
              <input 
                type="password" 
                className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white focus:border-yellow-400 transition-colors outline-none"
                value={passData.newPassword}
                onChange={e => setPassData({...passData, newPassword: e.target.value})}
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 font-bold block mb-1">CONFIRM NEW</label>
              <input 
                type="password" 
                className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white focus:border-yellow-400 transition-colors outline-none"
                value={passData.confirmPassword}
                onChange={e => setPassData({...passData, confirmPassword: e.target.value})}
              />
            </div>
          </div>
          
          {/* MESSAGES */}
          {error && <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-lg text-red-400 text-sm font-bold flex items-center gap-2"><AlertTriangle size={16}/> {error}</div>}
          {message && <div className="bg-green-500/10 border border-green-500/20 p-3 rounded-lg text-green-400 text-sm font-bold">{message}</div>}

          <button className="w-full flex justify-center items-center gap-2 bg-yellow-600 hover:bg-yellow-500 text-black px-6 py-3 rounded-xl font-bold transition-all mt-4 shadow-lg shadow-yellow-900/20">
            <Save size={18}/> UPDATE PASSWORD
          </button>
        </form>
      </div>
    </div>
  );
};

export default Settings;