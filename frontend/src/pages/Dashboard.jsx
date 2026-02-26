import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { LayoutDashboard, AlertTriangle, CheckCircle2, Clock, Activity, Zap, HeartPulse, Bell, Calendar, ChevronRight, XCircle, Wrench, Timer, Briefcase, Shield } from "lucide-react";

const Dashboard = () => {
  const navigate = useNavigate();
  const [permits, setPermits] = useState([]);
  const [assets, setAssets] = useState([]);
  const [maintenanceDue, setMaintenanceDue] = useState([]);
  const [apiError, setApiError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // --- USER CONTEXT ---
  const [user, setUser] = useState({ role: "Guest", department: "", permissions: {} });

  const getAuth = () => ({ headers: { Authorization: `Bearer ${sessionStorage.getItem("token")}` } });

  const formatDisplayDate = (dateString) => {
      if (!dateString) return "N/A";
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }).replace(/ /g, '-');
  };

  useEffect(() => {
    try {
        const storedUser = JSON.parse(sessionStorage.getItem("user") || "{}");
        setUser(storedUser);
    } catch (e) { console.error("User Load Error", e); }

    const fetchData = async () => {
      try { 
          const headers = getAuth();
          const permitsRes = await axios.get("/api/permits/all", headers); 
          setPermits(permitsRes.data); 

          const assetsRes = await axios.get("/api/assets", headers);
          setAssets(assetsRes.data);

          try {
            const maintRes = await axios.get("/api/assets/maintenance/all", headers); 
            setMaintenanceDue(maintRes.data);
            setApiError(false);
          } catch (e) {
            setApiError(true);
          }
      } catch (err) { console.error("Dashboard Fetch Error:", err); } finally {
          setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // --- PERMISSION LOGIC FOR NOTIFICATIONS ---
  // If SuperAdmin OR has the new 'perm_all_notifications' checked, they see everything in the bell/action box
  const canSeeAllNotifications = user.role === 'SuperAdmin' || user.perm_all_notifications === true || user.perm_all_notifications === 1 || user.permissions?.perm_all_notifications === true || user.permissions?.perm_all_notifications === 1;
  
  // Create a fast lookup Set for assets belonging to this user's department
  const myDeptAssetIds = new Set(assets.filter(a => a.department === user.department).map(a => a.id));

  // --- DATE LOGIC ---
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcomingLimit = new Date();
  upcomingLimit.setDate(today.getDate() + 15);
  upcomingLimit.setHours(23, 59, 59, 999);

  // --- DEPARTMENT-SPECIFIC NOTIFICATIONS (ACTION REQUIRED) ---
  const overdueMaintenance = maintenanceDue.filter(task => {
      if (!task.next_due_date) return false;
      const isMyDept = canSeeAllNotifications || myDeptAssetIds.has(task.asset_id);
      const dueDate = new Date(task.next_due_date);
      dueDate.setHours(0, 0, 0, 0);
      return isMyDept && dueDate <= today && task.status !== 'Completed';
  });

  const upcomingMaintenance = maintenanceDue.filter(task => {
      if (!task.next_due_date) return false;
      const isMyDept = canSeeAllNotifications || myDeptAssetIds.has(task.asset_id);
      const dueDate = new Date(task.next_due_date);
      dueDate.setHours(0, 0, 0, 0);
      return isMyDept && dueDate > today && dueDate <= upcomingLimit && task.status !== 'Completed';
  });

  const myDeptRequests = permits.filter(p => 
      p.status === 'OPEN' && 
      (canSeeAllNotifications || p.receiver_department === user.department || p.issuer_department === user.department)
  );

  const isSafetyUser = user.role === 'Safety Supervisor' || user.perm_approve_safety === true || user.permissions?.perm_approve_safety === true;
  const safetyPending = (isSafetyUser || canSeeAllNotifications) ? permits.filter(p => p.status === 'OPEN') : [];

  const hasNotifications = overdueMaintenance.length > 0 || upcomingMaintenance.length > 0 || myDeptRequests.length > 0 || safetyPending.length > 0;

  // --- PLANT-WIDE OVERVIEW (KPIs & LISTS) ---
  // These remain plant-wide so HODs can see the overall plant status, as requested.
  const openPermits = permits.filter(p => p.status === 'OPEN'); 
  const activePermits = permits.filter(p => p.status === 'APPROVED' || p.status === 'IN PROGRESS'); // Fixed bug here!
  const criticalPermits = permits.filter(p => p.priority === 'Critical' && p.status !== 'CLOSED');
  
  const assetsInMaintenance = new Set(permits.filter(p => p.status === 'OPEN' || p.status === 'APPROVED' || p.status === 'IN PROGRESS').map(p => p.asset_id));
  const healthyCount = Math.max(0, assets.length - assetsInMaintenance.size);

  // --- NAVIGATION HELPERS ---
  const goToAsset = (tag) => navigate('/assets', { state: { searchTag: tag } });
  const goToPermit = (tag) => navigate('/permits', { state: { searchTag: tag } });

  return (
    <div className="p-8 max-w-[1800px] mx-auto animate-in fade-in space-y-8">
      
      {/* --- NOTIFICATION CENTER (DEPARTMENT SPECIFIC) --- */}
      {(hasNotifications) && (
          <div className="bg-[#1a1a1a] border border-orange-500/30 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-orange-500"></div>
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <Bell className="text-orange-500 animate-pulse" /> ACTION REQUIRED
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  
                  {/* Incoming Department Requests */}
                  {myDeptRequests.length > 0 && (
                      <div onClick={() => navigate('/permits')} className="bg-purple-900/10 border border-purple-500/20 p-4 rounded-xl flex flex-col gap-3 cursor-pointer hover:bg-purple-900/20 hover:border-purple-500/50 hover:scale-[1.02] transition-all group">
                          <div className="flex items-start gap-3">
                              <Briefcase className="text-purple-400 mt-1 group-hover:scale-110 transition-transform" size={20}/>
                              <div>
                                  <div className="text-purple-400 font-bold text-sm">Incoming Requests</div>
                                  <div className="text-2xl font-black text-white">{myDeptRequests.length} <span className="text-xs font-normal text-gray-400">For {canSeeAllNotifications ? "All Depts" : user.department}</span></div>
                              </div>
                          </div>
                          <div className="mt-2 space-y-2 border-t border-purple-500/20 pt-2 max-h-40 overflow-y-auto custom-scrollbar">
                              {myDeptRequests.map(p => (
                                  <div key={p.id} onClick={(e) => { e.stopPropagation(); goToPermit(p.tag_number); }} className="bg-black/40 p-2 rounded border border-white/5 hover:bg-white/10 transition-colors">
                                      <div className="text-xs font-bold text-white flex justify-between"><span>{p.tag_number}</span><span className="text-purple-400 font-mono text-[10px]">OPEN</span></div>
                                      <div className="text-[10px] text-gray-400 mt-1 truncate">{p.description}</div>
                                  </div>
                              ))}
                          </div>
                      </div>
                  )}

                  {/* Safety Clearance */}
                  {safetyPending.length > 0 && (
                      <div onClick={() => navigate('/permits')} className="bg-yellow-900/10 border border-yellow-500/20 p-4 rounded-xl flex flex-col gap-3 cursor-pointer hover:bg-yellow-900/20 hover:border-yellow-500/50 hover:scale-[1.02] transition-all group">
                          <div className="flex items-start gap-3">
                              <Shield className="text-yellow-400 mt-1 group-hover:scale-110 transition-transform" size={20}/>
                              <div>
                                  <div className="text-yellow-400 font-bold text-sm">Safety Clearance</div>
                                  <div className="text-2xl font-black text-white">{safetyPending.length} <span className="text-xs font-normal text-gray-400">Review Needed</span></div>
                              </div>
                          </div>
                          <div className="mt-2 space-y-2 border-t border-yellow-500/20 pt-2 max-h-40 overflow-y-auto custom-scrollbar">
                              {safetyPending.map(p => (
                                  <div key={p.id} onClick={(e) => { e.stopPropagation(); goToPermit(p.tag_number); }} className="bg-black/40 p-2 rounded border border-white/5 hover:bg-white/10 transition-colors">
                                      <div className="text-xs font-bold text-white flex justify-between"><span>{p.tag_number}</span><span className="text-yellow-400 text-[10px]">HIGH RISK</span></div>
                                      <div className="text-[10px] text-gray-400 mt-1 truncate">{p.description}</div>
                                  </div>
                              ))}
                          </div>
                      </div>
                  )}

                  {/* Overdue Maintenance */}
                  {overdueMaintenance.length > 0 && (
                      <div onClick={() => navigate('/assets')} className="bg-red-900/10 border border-red-500/20 p-4 rounded-xl flex flex-col gap-3 cursor-pointer hover:bg-red-900/20 hover:border-red-500/50 hover:scale-[1.02] transition-all group">
                          <div className="flex items-start gap-3">
                              <Calendar className="text-red-400 mt-1 group-hover:scale-110 transition-transform" size={20}/>
                              <div>
                                  <div className="text-red-400 font-bold text-sm">Overdue Maintenance</div>
                                  <div className="text-2xl font-black text-white">{overdueMaintenance.length} <span className="text-xs font-normal text-gray-400">Assets</span></div>
                              </div>
                          </div>
                          <div className="mt-2 space-y-2 border-t border-red-500/20 pt-2 max-h-40 overflow-y-auto custom-scrollbar">
                              {overdueMaintenance.map(task => (
                                  <div key={task.id} onClick={(e) => { e.stopPropagation(); goToAsset(task.tag_number); }} className="bg-black/40 p-2 rounded border border-white/5 hover:bg-white/10 transition-colors">
                                      <div className="text-xs font-bold text-white flex justify-between"><span className="truncate w-24">{task.asset_name}</span><span className="text-red-400 font-mono text-[10px]">{formatDisplayDate(task.next_due_date)}</span></div>
                                      <div className="text-[10px] text-gray-400 mt-1 truncate"><Wrench size={10} className="inline mr-1"/>{task.task_name}</div>
                                  </div>
                              ))}
                          </div>
                      </div>
                  )}

                  {/* Upcoming Maintenance */}
                  {upcomingMaintenance.length > 0 && (
                      <div onClick={() => navigate('/assets')} className="bg-orange-900/10 border border-orange-500/20 p-4 rounded-xl flex flex-col gap-3 cursor-pointer hover:bg-orange-900/20 hover:border-orange-500/50 hover:scale-[1.02] transition-all group">
                          <div className="flex items-start gap-3">
                              <Timer className="text-orange-400 mt-1 group-hover:scale-110 transition-transform" size={20}/>
                              <div>
                                  <div className="text-orange-400 font-bold text-sm">Upcoming (15 Days)</div>
                                  <div className="text-2xl font-black text-white">{upcomingMaintenance.length} <span className="text-xs font-normal text-gray-400">Scheduled</span></div>
                              </div>
                          </div>
                          <div className="mt-2 space-y-2 border-t border-orange-500/20 pt-2 max-h-40 overflow-y-auto custom-scrollbar">
                              {upcomingMaintenance.map(task => (
                                  <div key={task.id} onClick={(e) => { e.stopPropagation(); goToAsset(task.tag_number); }} className="bg-black/40 p-2 rounded border border-white/5 hover:bg-white/10 transition-colors">
                                      <div className="text-xs font-bold text-white flex justify-between"><span className="truncate w-24">{task.asset_name}</span><span className="text-orange-400 font-mono text-[10px]">{formatDisplayDate(task.next_due_date)}</span></div>
                                      <div className="text-[10px] text-gray-400 mt-1 truncate"><Clock size={10} className="inline mr-1"/>{task.task_name}</div>
                                  </div>
                              ))}
                          </div>
                      </div>
                  )}
              </div>
          </div>
      )}

      {/* --- STANDARD DASHBOARD HEADER --- */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">PLANT OVERVIEW</h1>
        <p className="text-gray-400 font-mono text-sm">LIVE STATUS MONITOR</p>
      </div>

      {/* KPI GRID (PLANT WIDE) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-green-500/10 to-transparent border border-green-500/20 p-6 rounded-2xl relative overflow-hidden group">
            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-all"><HeartPulse size={100} className="text-green-500"/></div>
            <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="p-3 bg-green-500/20 rounded-lg text-green-400"><CheckCircle2 size={24} /></div>
                <span className="text-4xl font-bold text-white">{healthyCount}</span>
            </div>
            <h3 className="text-gray-400 font-mono text-xs tracking-widest relative z-10">HEALTHY ASSETS</h3>
        </div>

        <div className="bg-gradient-to-br from-yellow-500/10 to-transparent border border-yellow-500/20 p-6 rounded-2xl">
            <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-yellow-500/20 rounded-lg text-yellow-400"><Clock size={24} /></div>
                <span className="text-4xl font-bold text-white">{openPermits.length}</span>
            </div>
            <h3 className="text-gray-400 font-mono text-xs tracking-widest">PENDING APPROVAL</h3>
        </div>

        <div className="bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/20 p-6 rounded-2xl">
            <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-blue-500/20 rounded-lg text-blue-400"><Zap size={24} /></div>
                <span className="text-4xl font-bold text-white">{activePermits.length}</span>
            </div>
            <h3 className="text-gray-400 font-mono text-xs tracking-widest">WORK IN PROGRESS</h3>
        </div>

        <div className="bg-gradient-to-br from-red-500/10 to-transparent border border-red-500/20 p-6 rounded-2xl">
            <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-red-500/20 rounded-lg text-red-400"><AlertTriangle size={24} /></div>
                <span className="text-4xl font-bold text-white">{criticalPermits.length}</span>
            </div>
            <h3 className="text-gray-400 font-mono text-xs tracking-widest">CRITICAL ISSUES</h3>
        </div>
      </div>

      {/* LISTS (PLANT WIDE) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#121212] border border-white/10 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2 border-b border-white/10 pb-4">
                <Activity className="text-yellow-400" /> RECENT REQUESTS
            </h3>
            <div className="space-y-3">
                {openPermits.length === 0 && <p className="text-gray-600 text-sm italic">No pending requests.</p>}
                {openPermits.map(permit => (
                    <div key={permit.id} onClick={() => goToPermit(permit.tag_number)} className="bg-white/5 border border-white/5 p-4 rounded-xl flex justify-between items-center group hover:bg-white/10 transition-all cursor-pointer">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-orange-400 font-mono font-bold text-xs">{permit.tag_number || "ASSET"}</span>
                                <span className="text-gray-500 text-[10px] uppercase">{permit.permit_type}</span>
                            </div>
                            <h4 className="font-bold text-gray-200 text-sm">{permit.description}</h4>
                        </div>
                        <span className="px-3 py-1 bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 rounded text-[10px] font-bold">OPEN</span>
                    </div>
                ))}
            </div>
        </div>

        <div className="bg-[#121212] border border-white/10 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2 border-b border-white/10 pb-4">
                <Zap className="text-blue-400" /> WORK IN PROGRESS
            </h3>
            <div className="space-y-3">
                {activePermits.length === 0 && <p className="text-gray-600 text-sm italic">No work currently active.</p>}
                {activePermits.map(permit => (
                    <div key={permit.id} onClick={() => goToPermit(permit.tag_number)} className="bg-blue-900/10 border border-blue-500/20 p-4 rounded-xl flex justify-between items-center cursor-pointer hover:bg-blue-900/20 transition-all">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-blue-400 font-mono font-bold text-xs">{permit.tag_number || "ASSET"}</span>
                            </div>
                            <h4 className="font-bold text-gray-200 text-sm">{permit.description}</h4>
                            <p className="text-[10px] text-gray-500 mt-1">Receiver: {permit.receiver_name}</p>
                        </div>
                        <span className="px-3 py-1 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded text-[10px] font-bold animate-pulse">ACTIVE</span>
                    </div>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;