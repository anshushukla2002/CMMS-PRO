import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Users, Shield, Edit2, Trash2, CheckSquare, Square, Save, RotateCcw, Lock, X, Key, Power, Plus } from "lucide-react";

// --- PERMISSION CELL ---
const PermissionCell = ({ user, field, onToggle }) => {
  if (!user) return null;
  const isSuper = user.role === 'SuperAdmin';
  const isActive = user[field] === true || user[field] === 1;

  if (isSuper) {
    return (
      <div className="flex justify-center items-center h-full opacity-50 cursor-not-allowed">
        <div className="p-2 bg-green-500/20 border border-green-500 rounded"><CheckSquare size={18} className="text-green-500" /></div>
      </div>
    );
  }
  return (
    <div onClick={() => onToggle(user.id, field)} className="flex justify-center items-center h-full cursor-pointer group">
      <div className={`p-2 rounded border transition-all ${isActive ? 'bg-green-500/20 border-green-500' : 'bg-white/5 border-white/10 group-hover:border-white/30'}`}>
        {isActive ? <CheckSquare size={18} className="text-green-500" /> : <Square size={18} className="text-gray-600 group-hover:text-gray-400" />}
      </div>
    </div>
  );
};

// --- MAIN COMPONENT ---
const UserManager = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("list");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  
  const [currentUser, setCurrentUser] = useState({ role: 'Guest', permissions: {} });

  const [deptList, setDeptList] = useState(["Electrical", "Mechanical", "Instrumentation", "Safety", "Production", "Civil", "IT", "HR"]);
  const [roleList, setRoleList] = useState(["Admin", "Manager", "HOD", "Safety Officer", "User"]);

  const [editingUser, setEditingUser] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);

  const [editForm, setEditForm] = useState({ full_name: "", username: "", role: "", department: "", password: "" });
  const [createForm, setCreateForm] = useState({ full_name: "", username: "", password: "", role: "User", department: "" });
  const [customDept, setCustomDept] = useState("");
  const [customRole, setCustomRole] = useState("");

  useEffect(() => { 
      let u = {};
      try { u = JSON.parse(sessionStorage.getItem("user")) || {}; } catch(e) {}
      setCurrentUser(u);

      const canManage = u.role === 'SuperAdmin' || u.permissions?.perm_manage_users;
      if (!canManage) {
          navigate("/dashboard"); 
          return;
      }

      fetchUsers(); 
  }, [navigate]);

  const getAuth = () => ({ headers: { Authorization: `Bearer ${sessionStorage.getItem("token")}` } });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await axios.get("/api/users", getAuth());
      const data = Array.isArray(res.data) ? res.data : [];
      setUsers(data);
      
      const existingDepts = [...new Set(data.map(u => u.department).filter(d => d && d !== "OTHER"))];
      const existingRoles = [...new Set(data.map(u => u.role).filter(r => r && r !== "SuperAdmin"))];
      setDeptList(prev => [...new Set([...prev, ...existingDepts])].sort());
      setRoleList(prev => [...new Set([...prev, ...existingRoles])].sort());

      setHasUnsavedChanges(false);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const canManage = currentUser.role === 'SuperAdmin' || currentUser.permissions?.perm_manage_users;
  const isSuperAdmin = currentUser.role === 'SuperAdmin';

  const togglePermission = (userId, field) => {
    setUsers(prev => prev.map(u => u.id === userId && u.role !== 'SuperAdmin' ? { ...u, [field]: !u[field] } : u));
    setHasUnsavedChanges(true);
  };

  const saveAllPermissions = async () => {
    if (!window.confirm("Save permission changes?")) return;
    setIsSaving(true);
    try {
      await axios.put("/api/users/batch-permissions", { users }, getAuth());
      const meRes = await axios.get("/api/auth/me", getAuth());
      const freshMe = meRes.data;
      sessionStorage.setItem("user", JSON.stringify(freshMe));
      alert("Permissions Saved Successfully!");
      if (freshMe.role !== 'SuperAdmin' && !freshMe.permissions?.perm_manage_users) {
          window.location.href = "/dashboard";
      } else {
          setHasUnsavedChanges(false);
      }
    } catch (err) { alert("Save Failed: " + (err.response?.data?.error || err.message)); } finally { setIsSaving(false); }
  };

  const handleDeleteUser = async (user) => { if (!window.confirm(`Are you sure you want to PERMANENTLY DELETE ${user.full_name}?`)) return; try { await axios.delete(`/api/users/${user.id}`, getAuth()); alert("User Deleted."); fetchUsers(); } catch (err) { alert("Delete Failed: " + (err.response?.data?.error || err.message)); } };
  const handleToggleStatus = async (user) => { try { await axios.put(`/api/users/${user.id}/status`, {}, getAuth()); setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_active: !u.is_active } : u)); } catch (err) { alert("Action Failed: " + err.message); } };
  const openEditModal = (user) => { setEditingUser(user); setEditForm({ full_name: user.full_name, username: user.username, role: user.role, department: user.department || "", password: "" }); };
  const saveUserEdit = async (e) => { e.preventDefault(); try { await axios.put(`/api/users/${editingUser.id}`, editForm, getAuth()); alert("User Updated!"); setEditingUser(null); fetchUsers(); } catch (err) { alert("Update Failed: " + (err.response?.data?.error || err.message)); } };
  const handleCreateUser = async (e) => { e.preventDefault(); const finalDept = createForm.department === "OTHER" ? customDept : createForm.department; const finalRole = createForm.role === "OTHER" ? customRole : createForm.role; if (!finalDept) return alert("Please specify a department."); if (!finalRole) return alert("Please specify a role."); const payload = { ...createForm, department: finalDept, role: finalRole }; try { await axios.post("/api/users", payload, getAuth()); alert("User Created Successfully!"); setCreateOpen(false); setCreateForm({ full_name: "", username: "", password: "", role: "User", department: "" }); setCustomDept(""); setCustomRole(""); fetchUsers(); } catch (err) { alert("Create Failed: " + (err.response?.data?.error || err.message)); } };

  if (!canManage && !loading) return null;

  return (
    <div className="p-6 max-w-[1600px] mx-auto animate-in fade-in pb-20">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3"><Users className="text-cyan-400" /> USER MANAGER</h1>
        <div className="flex gap-4">
            {canManage && (<button onClick={() => setCreateOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg font-bold shadow-lg hover:shadow-cyan-500/20 transition-all"><Plus size={18}/> NEW USER</button>)}
            <div className="flex bg-[#121212] p-1 rounded-lg border border-white/10"><button onClick={() => setActiveTab("list")} className={`px-4 py-2 rounded-md text-xs font-bold transition-all ${activeTab === "list" ? "bg-white/10 text-white" : "text-gray-500 hover:text-white"}`}>USER LIST</button><button onClick={() => setActiveTab("matrix")} className={`px-4 py-2 rounded-md text-xs font-bold transition-all ${activeTab === "matrix" ? "bg-purple-600 text-white shadow-lg" : "text-gray-500 hover:text-white"}`}>PERMISSION MATRIX</button></div>
        </div>
      </div>

      {loading ? <div className="text-white text-center p-10">Loading...</div> : activeTab === "list" ? (
        <div className="bg-[#121212] rounded-2xl border border-white/10 overflow-hidden">
          <table className="w-full text-left text-sm text-gray-400">
            <thead className="bg-black/20 text-xs uppercase font-bold text-gray-500">
              <tr><th className="p-4">Name</th><th className="p-4">Username</th><th className="p-4">Role</th><th className="p-4">Dept</th><th className="p-4 text-center">Status</th><th className="p-4 text-right">Actions</th></tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-t border-white/5 hover:bg-white/5 group">
                  <td className="p-4 font-bold text-white">{u.full_name}</td>
                  <td className="p-4 font-mono text-cyan-400">{u.username}</td>
                  <td className="p-4"><span className={`px-2 py-1 rounded text-xs border ${u.role === 'SuperAdmin' ? 'border-yellow-500 text-yellow-400' : 'border-white/10'}`}>{u.role}</span></td>
                  <td className="p-4">{u.department || "-"}</td>
                  <td className="p-4 text-center">
                    {u.role === 'SuperAdmin' ? (<span className="text-[10px] font-bold text-green-500 bg-green-500/10 px-2 py-1 rounded border border-green-500/20">ALWAYS ACTIVE</span>) : (<span className={`text-[10px] font-bold px-2 py-1 rounded border ${u.is_active ? 'text-green-400 bg-green-500/10 border-green-500/20' : 'text-red-400 bg-red-500/10 border-red-500/20'}`}>{u.is_active ? "ACTIVE" : "INACTIVE"}</span>)}
                  </td>
                  <td className="p-4 text-right flex justify-end gap-2">
                    {canManage && u.role !== 'SuperAdmin' && (<><button onClick={() => openEditModal(u)} className="p-2 hover:text-white hover:bg-white/10 rounded" title="Edit"><Edit2 size={16}/></button><button onClick={() => handleToggleStatus(u)} className={`p-2 rounded transition-colors ${u.is_active ? 'text-green-500 hover:bg-green-500/20' : 'text-gray-500 hover:text-white hover:bg-white/10'}`} title={u.is_active ? "Deactivate" : "Activate"}><Power size={16}/></button></>)}
                    {isSuperAdmin && u.role !== 'SuperAdmin' && (<button onClick={() => handleDeleteUser(u)} className="p-2 text-red-500 hover:bg-red-900/20 rounded" title="Delete User"><Trash2 size={16}/></button>)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-[#121212] p-4 rounded-xl border border-white/10 sticky top-0 z-20">
            <div className="text-sm text-gray-400 flex items-center gap-2"><Shield size={16} className="text-purple-400"/><span>Manage Access. <strong className="text-yellow-500">Changes require saving.</strong></span></div>
            <div className="flex gap-3 h-10">
              {/* THE BUTTONS ARE GUARANTEED TO RENDER HERE WHEN hasUnsavedChanges IS TRUE */}
              {hasUnsavedChanges && (
                <>
                  <button onClick={fetchUsers} disabled={isSaving} className="px-4 py-2 rounded-lg border border-white/10 text-gray-400 hover:text-white text-xs font-bold flex items-center gap-2 transition-all">
                    <RotateCcw size={14}/> RESET
                  </button>
                  <button onClick={saveAllPermissions} disabled={isSaving} className="px-6 py-2 rounded-lg bg-green-600 hover:bg-green-500 text-white text-xs font-bold shadow-lg flex items-center gap-2 transition-all animate-in zoom-in-95">
                    <Save size={14}/> {isSaving ? "SAVING..." : "SAVE CHANGES"}
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="bg-[#121212] rounded-2xl border border-white/10 overflow-hidden overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead><tr className="bg-black/40 text-[10px] uppercase font-bold text-gray-500 border-b border-white/10">
                  <th className="p-4 min-w-[200px] bg-[#1a1a1a]">User</th>
                  <th className="p-4 text-center">Add Assets</th>
                  <th className="p-4 text-center">Edit Assets</th>
                  <th className="p-4 text-center">Delete Assets</th>
                  <th className="p-4 text-center">Import Excel</th>
                  <th className="p-4 text-center">Upload Docs</th>
                  <th className="p-4 text-center">Manage Users</th>
                  <th className="p-4 text-center">Request Permit</th>
                  <th className="p-4 text-center">Safety Clearance</th>
                  <th className="p-4 text-center">Start Work</th>
                  <th className="p-4 text-center">Perform Maint.</th>
                  <th className="p-4 text-center bg-purple-900/10 text-purple-400 border-l border-white/10">Maint (Other Dept)</th>
                  <th className="p-4 text-center bg-orange-900/10 text-orange-400 border-l border-white/10">All Notifications</th>
              </tr></thead>
              <tbody className="text-sm">{users.map(u => (<tr key={u.id} className="border-b border-white/5 hover:bg-white/5 group">
                  <td className="p-4 bg-[#121212] group-hover:bg-[#1a1a1a] border-r border-white/5"><div className="font-bold text-white">{u.full_name}</div><div className="text-xs text-cyan-500 flex items-center gap-1">{u.role}{u.role === 'SuperAdmin' && <Lock size={10} className="text-yellow-500"/>}</div></td>
                  <td className="p-2"><PermissionCell user={u} field="perm_add_assets" onToggle={togglePermission} /></td>
                  <td className="p-2"><PermissionCell user={u} field="perm_edit_assets" onToggle={togglePermission} /></td>
                  <td className="p-2"><PermissionCell user={u} field="perm_delete_assets" onToggle={togglePermission} /></td>
                  <td className="p-2"><PermissionCell user={u} field="perm_import_assets" onToggle={togglePermission} /></td>
                  <td className="p-2"><PermissionCell user={u} field="perm_upload_docs" onToggle={togglePermission} /></td>
                  <td className="p-2"><PermissionCell user={u} field="perm_manage_users" onToggle={togglePermission} /></td>
                  <td className="p-2"><PermissionCell user={u} field="perm_request_permit" onToggle={togglePermission} /></td>
                  <td className="p-2"><PermissionCell user={u} field="perm_approve_safety" onToggle={togglePermission} /></td>
                  <td className="p-2"><PermissionCell user={u} field="perm_start_work" onToggle={togglePermission} /></td>
                  <td className="p-2"><PermissionCell user={u} field="perm_perform_maintenance" onToggle={togglePermission} /></td>
                  <td className="p-2 bg-purple-900/5 border-l border-white/10"><PermissionCell user={u} field="perm_perform_maintenance_other" onToggle={togglePermission} /></td>
                  <td className="p-2 bg-orange-900/5 border-l border-white/10"><PermissionCell user={u} field="perm_all_notifications" onToggle={togglePermission} /></td>
              </tr>))}</tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODALS */}
      {isCreateOpen && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
              <div className="bg-[#1a1a1a] w-full max-w-lg rounded-2xl border border-white/20 shadow-2xl p-6">
                  <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4"><h2 className="text-xl font-bold text-white flex items-center gap-2"><Plus className="text-cyan-400"/> Create New User</h2><button onClick={() => setCreateOpen(false)} className="text-gray-500 hover:text-white"><X size={20}/></button></div>
                  <form onSubmit={handleCreateUser} className="space-y-4">
                      <div><label className="text-xs text-gray-500 font-bold mb-1 block">Full Name</label><input className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 outline-none" required value={createForm.full_name} onChange={e => setCreateForm({...createForm, full_name: e.target.value})} /></div>
                      <div className="grid grid-cols-2 gap-4"><div><label className="text-xs text-gray-500 font-bold mb-1 block">Username (Login ID)</label><input className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 outline-none" required value={createForm.username} onChange={e => setCreateForm({...createForm, username: e.target.value})} /></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Role</label><select className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 outline-none" value={createForm.role} onChange={e => setCreateForm({...createForm, role: e.target.value})}>{roleList.map(r => <option key={r} value={r}>{r}</option>)}<option value="OTHER" className="text-yellow-400 font-bold">+ OTHER (NEW)</option></select></div></div>
                      {createForm.role === 'OTHER' && (<div className="animate-in fade-in slide-in-from-top-2"><input className="w-full bg-yellow-900/10 border border-yellow-500/50 rounded-lg p-3 text-yellow-200 focus:border-yellow-400 outline-none" placeholder="Enter New Role..." value={customRole} onChange={e => setCustomRole(e.target.value)} autoFocus required /></div>)}
                      <div><label className="text-xs text-gray-500 font-bold mb-1 block">Department</label><select className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 outline-none" value={createForm.department} onChange={e => setCreateForm({...createForm, department: e.target.value})}><option value="">Select Department...</option>{deptList.map(d => <option key={d} value={d}>{d}</option>)}<option value="OTHER" className="text-yellow-400 font-bold">+ OTHER (NEW)</option></select></div>
                      {createForm.department === 'OTHER' && (<div className="animate-in fade-in slide-in-from-top-2"><input className="w-full bg-yellow-900/10 border border-yellow-500/50 rounded-lg p-3 text-yellow-200 focus:border-yellow-400 outline-none" placeholder="Enter New Department..." value={customDept} onChange={e => setCustomDept(e.target.value)} autoFocus required /></div>)}
                      <div><label className="text-xs text-gray-500 font-bold mb-1 block">Initial Password</label><input type="password" className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 outline-none" required value={createForm.password} onChange={e => setCreateForm({...createForm, password: e.target.value})} /></div>
                      <div className="flex justify-end gap-3 pt-4"><button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg text-gray-400 hover:text-white">Cancel</button><button className="px-6 py-2 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold shadow-lg">Create User</button></div>
                  </form>
              </div>
          </div>
      )}

      {editingUser && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
              <div className="bg-[#1a1a1a] w-full max-w-lg rounded-2xl border border-white/20 shadow-2xl p-6">
                  <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4"><h2 className="text-xl font-bold text-white flex items-center gap-2"><Edit2 className="text-cyan-400"/> Edit User</h2><button onClick={() => setEditingUser(null)} className="text-gray-500 hover:text-white"><X size={20}/></button></div>
                  <form onSubmit={saveUserEdit} className="space-y-4">
                      <div><label className="text-xs text-gray-500 font-bold mb-1 block">Full Name</label><input className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 outline-none" required value={editForm.full_name} onChange={e => setEditForm({...editForm, full_name: e.target.value})} /></div>
                      <div className="grid grid-cols-2 gap-4"><div><label className="text-xs text-gray-500 font-bold mb-1 block">Username</label><input className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 outline-none" required value={editForm.username} onChange={e => setEditForm({...editForm, username: e.target.value})} /></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Role</label><select className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 outline-none" value={editForm.role} onChange={e => setEditForm({...editForm, role: e.target.value})}>{roleList.map(r => <option key={r} value={r}>{r}</option>)}</select></div></div>
                      <div><label className="text-xs text-gray-500 font-bold mb-1 block">Department</label><input className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 outline-none" value={editForm.department} onChange={e => setEditForm({...editForm, department: e.target.value})} /></div>
                      <div className="bg-white/5 p-4 rounded-xl border border-white/10"><label className="text-xs text-orange-400 font-bold mb-1 flex items-center gap-2"><Key size={12}/> Reset Password (Optional)</label><input type="password" className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white focus:border-orange-500 outline-none" placeholder="Enter new password to reset..." value={editForm.password} onChange={e => setEditForm({...editForm, password: e.target.value})} /></div>
                      <div className="flex justify-end gap-3 pt-4"><button type="button" onClick={() => setEditingUser(null)} className="px-4 py-2 rounded-lg text-gray-400 hover:text-white">Cancel</button><button className="px-6 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold shadow-lg">Save Changes</button></div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};

export default UserManager;