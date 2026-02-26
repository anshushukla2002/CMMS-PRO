import { useState, useEffect } from "react";
import axios from "axios";
import { Lock, User, Server, AlertTriangle, Loader2 } from "lucide-react";

const Login = () => {
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // --- SECURITY: WIPE & TRAP ---
  useEffect(() => {
    sessionStorage.clear();
    localStorage.clear();
    
    // Push dummy state to trap "Back" button
    window.history.pushState(null, null, window.location.href);
    window.onpopstate = function () {
        window.history.go(1);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await axios.post("/api/auth/login", formData);
      
      // Save to RAM (Session) ONLY
      sessionStorage.setItem("token", res.data.token);
      sessionStorage.setItem("user", JSON.stringify(res.data.user));
      
      // HARD REDIRECT to Dashboard (Starts fresh history)
      window.location.replace("/dashboard");
      
    } catch (err) {
      const msg = err.response?.data?.error || "Connection to Server Failed";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/20 via-[#050505] to-[#050505] pointer-events-none"></div>

      <div className="w-full max-w-md bg-[#121212] border border-white/10 rounded-2xl p-8 shadow-2xl relative z-10 backdrop-blur-xl">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-tr from-cyan-600 to-blue-600 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg shadow-cyan-900/50">
            <Server size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight mb-2">CMMS<span className="text-cyan-400">PRO</span></h1>
          
          <div className="flex flex-col items-center justify-center opacity-90 border-t border-white/10 pt-2 w-fit mx-auto">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">by MAYANK SHUKLA</span>
              <span className="text-[10px] font-mono text-cyan-500">employee ID A-49</span>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400 text-sm flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
            <AlertTriangle size={18} className="shrink-0"/> <span className="font-bold">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative group">
            <User className="absolute left-3 top-3.5 text-gray-500 group-focus-within:text-cyan-400 transition-colors" size={20} />
            <input
              type="text"
              placeholder="Username"
              className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 transition-all"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
            />
          </div>

          <div className="relative group">
            <Lock className="absolute left-3 top-3.5 text-gray-500 group-focus-within:text-cyan-400 transition-colors" size={20} />
            <input
              type="password"
              placeholder="Password"
              className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 transition-all"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
          </div>

          <button
            disabled={isLoading}
            className={`w-full py-3.5 rounded-xl font-bold text-white shadow-lg flex items-center justify-center gap-2 transition-all transform active:scale-95 ${
              isLoading 
                ? "bg-gray-800 cursor-not-allowed" 
                : "bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 hover:shadow-cyan-500/25"
            }`}
          >
            {isLoading ? <Loader2 className="animate-spin" size={20}/> : "SECURE LOGIN"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;