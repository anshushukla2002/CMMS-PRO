import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import { useLocation } from "react-router-dom"; // Import Location
import { Database, Search, Plus, Bell, FileSpreadsheet, X, Check, ArrowRight, Settings, Upload, Trash2, FileText, Download, ChevronRight, Activity, Layers, Tag, MapPin, Briefcase, Edit2, Table, CheckSquare, Square, RefreshCcw, AlertTriangle, Loader2, Link, BookOpen, Eye, Shield, Flame, Zap, HardHat, AlertOctagon, Lock, Clock, User, Box, FlaskConical, Calendar, Wrench, CheckCircle2, PackagePlus, MinusCircle, ListTodo, Globe, Users, Building2, UserCheck, MoreVertical, Filter, ArrowUpDown, Wand2, Printer, History, ClipboardList } from "lucide-react";
const safeParse = (data) => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (typeof data === 'string') {
        try {
            const parsed = JSON.parse(data);
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }
    return [];
};
// --- PRINT COMPONENT ---
// --- PRINT COMPONENT (WITH ADVANCED FILTERS) ---
const AssetPrintModal = ({ asset, maintenance = [], permits = [], type, onClose }) => {
    const isHistoryCard = type === 'HISTORY'; 
    
    // --- NEW: Filter States ---
    const [filterMode, setFilterMode] = useState('ALL'); // 'ALL', 'LIMIT', 'DATE'
    const [limitNum, setLimitNum] = useState(5);
    const [startDate, setStartDate] = useState(() => {
        const d = new Date(); d.setMonth(d.getMonth() - 1); return d.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

    const safeParse = (data) => {
        try {
            if (Array.isArray(data)) return data;
            return JSON.parse(data || "[]");
        } catch (e) { return []; }
    };

    const formatDate = (d) => {
        if(!d) return "-";
        return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    // --- APPLY FILTERS BEFORE RENDERING ---
    let filteredPermits = Array.isArray(permits) ? [...permits] : [];
    let filteredMaintenance = Array.isArray(maintenance) ? [...maintenance] : [];

    // Sort descending by date so "latest" records are always at the top
    filteredPermits.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    filteredMaintenance.sort((a, b) => new Date(b.last_maintenance_date || 0) - new Date(a.last_maintenance_date || 0));

    if (filterMode === 'LIMIT') {
        const limit = Math.max(1, limitNum);
        filteredPermits = filteredPermits.slice(0, limit);
        filteredMaintenance = filteredMaintenance.slice(0, limit);
    } else if (filterMode === 'DATE') {
        const sDate = new Date(startDate); sDate.setHours(0,0,0,0);
        const eDate = new Date(endDate); eDate.setHours(23,59,59,999);
        
        filteredPermits = filteredPermits.filter(p => {
            if (!p.created_at) return false;
            const d = new Date(p.created_at);
            return d >= sDate && d <= eDate;
        });
        filteredMaintenance = filteredMaintenance.filter(m => {
            if (!m.last_maintenance_date) return false;
            const d = new Date(m.last_maintenance_date);
            return d >= sDate && d <= eDate;
        });
    }

    return (
        <div className="fixed inset-0 z-[9999] bg-black/80 flex flex-col items-center backdrop-blur-sm overflow-y-auto">
            
            {/* --- NO-PRINT FILTER BAR --- */}
            <div className="w-full bg-[#121212] border-b border-white/20 p-4 flex justify-between items-center shadow-2xl no-print sticky top-0 z-50 text-white">
                <div className="flex items-center gap-6">
                    <h3 className="font-bold text-lg flex items-center gap-2 text-blue-400"><Printer size={20}/> PRINT PREVIEW</h3>
                    
                    <div className="flex items-center gap-2 bg-white/5 p-2 rounded-lg border border-white/10">
                        <span className="text-xs font-bold text-gray-400 uppercase">Filter Records:</span>
                        <select className="bg-black border border-white/20 rounded p-1 text-xs outline-none focus:border-cyan-500" value={filterMode} onChange={e => setFilterMode(e.target.value)}>
                            <option value="ALL">Show All Records</option>
                            <option value="LIMIT">By Number of Records</option>
                            <option value="DATE">By Date Range</option>
                        </select>
                    </div>

                    {filterMode === 'LIMIT' && (
                        <div className="flex items-center gap-2 bg-white/5 p-2 rounded-lg border border-white/10 animate-in fade-in">
                            <span className="text-xs font-bold text-gray-400 uppercase">Show Last:</span>
                            <input type="number" min="1" className="w-16 bg-black border border-white/20 rounded p-1 text-xs outline-none focus:border-cyan-500 text-center" value={limitNum} onChange={e => setLimitNum(parseInt(e.target.value) || 1)} />
                            <span className="text-xs font-bold text-gray-400 uppercase">Records</span>
                        </div>
                    )}

                    {filterMode === 'DATE' && (
                        <div className="flex items-center gap-2 bg-white/5 p-2 rounded-lg border border-white/10 animate-in fade-in">
                            <span className="text-xs font-bold text-gray-400 uppercase">From:</span>
                            <input type="date" className="bg-black border border-white/20 rounded p-1 text-xs outline-none focus:border-cyan-500" value={startDate} onChange={e => setStartDate(e.target.value)} />
                            <span className="text-xs font-bold text-gray-400 uppercase ml-2">To:</span>
                            <input type="date" className="bg-black border border-white/20 rounded p-1 text-xs outline-none focus:border-cyan-500" value={endDate} onChange={e => setEndDate(e.target.value)} />
                        </div>
                    )}
                </div>

                <div className="flex gap-3">
                    <button onClick={onClose} className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-2 rounded font-bold shadow-lg">CANCEL</button>
                    <button onClick={() => window.print()} className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded font-bold shadow-lg flex items-center gap-2">
                        <Printer size={18}/> PRINT {isHistoryCard ? "HISTORY CARD" : "RECORD"}
                    </button>
                </div>
            </div>

            {/* --- PRINT SHEET PREVIEW --- */}
            <div className="bg-white text-black w-[210mm] min-h-[297mm] p-[10mm] shadow-2xl print-sheet border border-black origin-top scale-100 my-8 font-arial text-sm">
                <div className="text-center mb-6 border-b-2 border-black pb-4">
                    <h1 className="font-bold text-xl uppercase tracking-wider mb-1">HL Agro Products Pvt. Ltd.</h1>
                    <h2 className="font-bold text-lg underline uppercase">{isHistoryCard ? "ASSET HISTORY CARD" : "SCHEDULED MAINTENANCE RECORD"}</h2>
                </div>

                <div className="border border-black mb-6">
                    <div className="bg-gray-200 font-bold p-1 border-b border-black text-center text-xs uppercase">Asset Information</div>
                    <div className="grid grid-cols-4 text-xs">
                        <div className="p-2 border-r border-b border-black font-bold bg-gray-50">Tag Number</div>
                        <div className="p-2 border-r border-b border-black font-mono font-bold">{asset.tag_number}</div>
                        <div className="p-2 border-r border-b border-black font-bold bg-gray-50">Asset Name</div>
                        <div className="p-2 border-b border-black font-bold">{asset.name}</div>
                        <div className="p-2 border-r border-b border-black font-bold bg-gray-50">Department</div>
                        <div className="p-2 border-r border-b border-black">{asset.department}</div>
                        <div className="p-2 border-r border-b border-black font-bold bg-gray-50">Category</div>
                        <div className="p-2 border-b border-black">{asset.category}</div>
                        <div className="p-2 border-r border-black font-bold bg-gray-50">Model / Make</div>
                        <div className="p-2 border-r border-black">{asset.model || "-"}</div>
                        <div className="p-2 border-r border-black font-bold bg-gray-50">Location</div>
                        <div className="p-2 border-black">{asset.section} {asset.sub_section ? `(${asset.sub_section})` : ""}</div>
                    </div>
                </div>

                {isHistoryCard && (
                    <div className="mb-6">
                        <h3 className="font-bold text-sm mb-2 uppercase border-b border-black pb-1">1. Work Permit Records (Safety & Repair History)</h3>
                        <table className="w-full text-xs border-collapse border border-black">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="border border-black p-2 text-center w-20">Permit ID</th>
                                    <th className="border border-black p-2 text-center w-24">Date Issued</th>
                                    <th className="border border-black p-2 text-left">Description of Work</th>
                                    <th className="border border-black p-2 text-center w-24">Nature</th>
                                    <th className="border border-black p-2 text-center w-24">Status</th>
                                    <th className="border border-black p-2 text-left w-32">Performed By</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredPermits.length > 0 ? filteredPermits.map((p, i) => (
                                    <tr key={i}>
                                        <td className="border border-black p-2 text-center font-mono">{p.id}</td>
                                        <td className="border border-black p-2 text-center">{formatDate(p.created_at)}</td>
                                        <td className="border border-black p-2">{p.description}</td>
                                        <td className="border border-black p-2 text-center text-[10px]">{safeParse(p.nature_of_work).join(", ")}</td>
                                        <td className="border border-black p-2 text-center font-bold text-[10px] uppercase">{p.status}</td>
                                        <td className="border border-black p-2">{p.receiver_name}</td>
                                    </tr>
                                )) : <tr><td colSpan={6} className="p-4 text-center italic text-gray-500">No Work Permits Found</td></tr>}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="mb-6">
                    <h3 className="font-bold text-sm mb-2 uppercase border-b border-black pb-1 flex justify-between">
                        <span>{isHistoryCard ? "2. Scheduled Maintenance Record" : "Scheduled Maintenance Record"}</span>
                    </h3>
                    <table className="w-full text-xs border-collapse border border-black">
                        <thead>
                            <tr className="bg-gray-100">
                                <th className="border border-black p-2 text-left w-1/4">Maintenance Task</th>
                                <th className="border border-black p-2 text-center w-20">Frequency</th>
                                <th className="border border-black p-2 text-center w-24 bg-gray-200">Last Performed</th>
                                <th className="border border-black p-2 text-center w-28">Performed By</th>
                                <th className="border border-black p-2 text-center w-24">Next Due</th>
                                <th className="border border-black p-2 text-left">Checklist & Parts</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredMaintenance.length > 0 ? filteredMaintenance.map((m, i) => (
                                <tr key={i}>
                                    <td className="border border-black p-2 font-bold">{m.task_name}</td>
                                    <td className="border border-black p-2 text-center">{m.frequency_days} Days</td>
                                    <td className="border border-black p-2 text-center font-bold bg-gray-50">{formatDate(m.last_maintenance_date)}</td>
                                    <td className="border border-black p-2 text-center text-[10px] font-bold uppercase text-blue-800">{m.performed_by || "-"}</td>
                                    <td className="border border-black p-2 text-center font-bold">{formatDate(m.next_due_date)}</td>
                                    <td className="border border-black p-1">
                                        <div className="text-[10px]">
                                            {safeParse(m.checklist).length > 0 && <div><strong>Steps:</strong> {safeParse(m.checklist).join(", ")}</div>}
                                            {safeParse(m.parts_required).length > 0 && <div><strong>Parts:</strong> {safeParse(m.parts_required).map(p => `${p.name} (${p.qty} ${p.unit || ''})`.trim()).join(', ')}</div>}
                                        </div>
                                    </td>
                                </tr>
                            )) : <tr><td colSpan={6} className="p-4 text-center italic text-gray-500">No Maintenance Records Found</td></tr>}
                        </tbody>
                    </table>
                </div>
                
                <div className="mt-10 pt-4 border-t border-black grid grid-cols-3 text-center text-xs">
                    <div>Printed By: {sessionStorage.getItem("user") ? JSON.parse(sessionStorage.getItem("user")).full_name : "System"}</div>
                    <div>Date: {new Date().toLocaleString()}</div>
                    <div>Verified By: __________________</div>
                </div>
            </div>
            <style>{` @media print { body * { visibility: hidden; } .print-sheet, .print-sheet * { visibility: visible; } .print-sheet { position: absolute; left: 0; top: 0; margin: 0; padding: 0; width: 100%; height: auto; box-shadow: none; border: none; } .no-print { display: none !important; } } `}</style>
        </div>
    );
};

const Assets = () => {
  const location = useLocation(); // Hook for checking incoming navigation state
  const [assets, setAssets] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [filterDept, setFilterDept] = useState("All");
  const [sortOption, setSortOption] = useState("newest");
  const [colFilters, setColFilters] = useState({ tag_number: "", name: "", section: "", department: "", category: "" });
  const [docs, setDocs] = useState([]);
  const [permits, setPermits] = useState([]);
  const [assetModalMode, setAssetModalMode] = useState('CREATE'); // 'CREATE' or 'EDIT'
  const [maintenanceList, setMaintenanceList] = useState([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [isLoadingPermits, setIsLoadingPermits] = useState(false);
  const [isPermitModalOpen, setPermitModalOpen] = useState(false);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isImportMode, setImportMode] = useState(false);
  const [isUploadOpen, setUploadOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false); 
  const [editingDocId, setEditingDocId] = useState(null); 
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadVisibility, setUploadVisibility] = useState("ALL"); 
  const [allUsers, setAllUsers] = useState([]); 
  const [selectedCustomUsers, setSelectedCustomUsers] = useState([]); 
  const [isLibraryOpen, setLibraryOpen] = useState(false);
  const [libraryDocs, setLibraryDocs] = useState([]);
  const [librarySearch, setLibrarySearch] = useState("");
  const [previewDoc, setPreviewDoc] = useState(null);
  const [isPerformMaintOpen, setPerformMaintOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [performChecklist, setPerformChecklist] = useState({});
  const [performForm, setPerformForm] = useState({ remarks: "", perform_date: new Date().toISOString().split('T')[0] });
  const [performPartsUsed, setPerformPartsUsed] = useState([{ name: "", qty: "", unit: "Nos." }]);

  const fetchNotifications = async () => {
      if (!user?.department) return;
      try {
          const res = await axios.get(`/api/notifications?department=${user.department}`, getAuth());
          setNotifications(res.data);
      } catch (err) {}
  };

  const handleMarkAsRead = async (id) => {
      try {
          await axios.post(`/api/notifications/${id}/read`, {}, getAuth());
          fetchNotifications(); // Refresh the list
      } catch (err) {}
  };

  // --- NEW: Custom Units State ---
  const defaultUnits = ["Nos.", "Kgs", "Meters", "Liters"];
  const [customUnits, setCustomUnits] = useState(() => {
      try { return JSON.parse(localStorage.getItem("cmms_custom_units")) || []; }
      catch(e) { return []; }
  });
  const [printMode, setPrintMode] = useState(null); 
  
  const [excelData, setExcelData] = useState([]); 
  const [excelHeaders, setExcelHeaders] = useState([]);
  const [selectedRowIndices, setSelectedRowIndices] = useState({}); 
  const [fieldConfig, setFieldConfig] = useState({ name: { mode: 'COLUMN', value: '' }, tag_number: { mode: 'COLUMN', value: '' }, serial_number: { mode: 'COLUMN', value: '' }, model: { mode: 'COLUMN', value: '' }, category: { mode: 'FIXED', value: 'General' }, department: { mode: 'FIXED', value: '' }, section: { mode: 'COLUMN', value: '' }, sub_section: { mode: 'COLUMN', value: '' }, location: { mode: 'COLUMN', value: '' } });
  const [importCustomValues, setImportCustomValues] = useState({ category: "", department: "" });
  const [specMapping, setSpecMapping] = useState({});
  const [globalSpecs, setGlobalSpecs] = useState([{ key: "", value: "" }]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newAsset, setNewAsset] = useState({ name: "", model: "", tag_number: "", serial_number: "", department: "", location: "", category: "", section: "", sub_section: "" });
  const [customCategory, setCustomCategory] = useState("");
  const [customDept, setCustomDept] = useState("");
  const [manualSpecs, setManualSpecs] = useState([{ key: "", value: "" }]);
  
  const getCurrentDateTime = () => { const now = new Date(); now.setMinutes(now.getMinutes() - now.getTimezoneOffset()); return now.toISOString().slice(0, 16); };
  const formatDisplayDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }).replace(/ /g, '-');
  };

  const [permitForm, setPermitForm] = useState({ description: "", receiver_name: "", receiver_department: "", priority: "Medium", valid_from: getCurrentDateTime(), valid_to: "", nature_of_work: [], hazards: [], controls: [], ppe: [] });
  const [maintForm, setMaintForm] = useState({ task_name: "", frequency_type: "Monthly", custom_days: "", last_maintenance_date: "" });
  const [maintParts, setMaintParts] = useState([{ name: "", qty: "", unit: "Nos." }]);
  const [maintTasks, setMaintTasks] = useState([{ text: "" }]);
  const [otherPPE, setOtherPPE] = useState("");
  const [showOtherPPE, setShowOtherPPE] = useState(false);
  const [categoryList, setCategoryList] = useState(["Motor", "Pump", "Sensor", "Valve", "PLC", "VFD", "Gearbox", "Fan"]);
  const [deptList, setDeptList] = useState(["Electrical", "Mechanical", "Instrumentation", "Safety", "Production", "Civil"]);

  const [user] = useState(() => JSON.parse(sessionStorage.getItem("user")) || { username: "User", role: "Guest", permissions: {} });
  
  const isSuper = ['SuperAdmin', 'Unit Head', 'Admin', 'Administrator'].includes(user.role);
  const perms = user.permissions || {};
  const canAdd = isSuper || perms.perm_add_assets; 
  const canImport = isSuper || perms.perm_import_assets; 
  const canUpload = isSuper || perms.perm_upload_docs;
  const canRequest = isSuper || perms.perm_request_permit;
  const canPerformMaint = isSuper || perms.perm_perform_maintenance; 
  const canEdit = (dept) => isSuper || (perms?.perm_edit_assets && user?.department?.trim().toLowerCase() === (dept || "").trim().toLowerCase()); // UPDATED
  const canDelete = (dept) => isSuper || (perms?.perm_delete_assets && user?.department?.trim().toLowerCase() === (dept || "").trim().toLowerCase()); // NEW
  const showDeptField = isSuper;

  const getAuth = () => ({ headers: { Authorization: `Bearer ${sessionStorage.getItem("token")}` } });

  // --- AUTOMATIC NAVIGATION HANDLER ---
  useEffect(() => {
      fetchAssets().then((data) => {
          if (location.state?.searchTag && data) {
              const targetAsset = data.find(a => a.tag_number === location.state.searchTag);
              if (targetAsset) {
                  setSelectedAsset(targetAsset); // Open Sidebar Details automatically
                  setSearch(location.state.searchTag); // Filter List
              }
          }
      });
      fetchDepartmentsAndUsers();
  }, [location.state]); // Re-run if navigation state changes

  useEffect(() => { 
      if (selectedAsset) { 
          setDocs([]); 
          setPermits([]); 
          setMaintenanceList([]); 
          fetchDocs(selectedAsset.id); 
          fetchPermits(selectedAsset.id); 
          fetchMaintenance(selectedAsset.id); 
          setMaintForm({ task_name: "", frequency_type: "Monthly", custom_days: "", last_maintenance_date: "" });
          setMaintParts([{ name: "", qty: "", unit: "Nos." }]);
          setMaintTasks([{ text: "" }]);
      } 
  }, [selectedAsset]);

  const mappedColumns = useMemo(() => {
    const map = {};
    Object.entries(fieldConfig).forEach(([field, config]) => {
      if (config.mode === 'COLUMN' && config.value) {
        map[config.value] = field;
      }
    });
    return map;
  }, [fieldConfig]);

  const validationStats = useMemo(() => {
    if (!isImportMode) return { valid: 0, invalid: 0, total: 0 };
    let valid = 0; let invalid = 0;
    const requiredFields = ['name', 'tag_number'];
    excelData.forEach((row, idx) => {
        if (!selectedRowIndices[idx]) return;
        let isRowValid = true;
        requiredFields.forEach(field => {
            const config = fieldConfig[field];
            if (config.mode === 'COLUMN') {
                if (!config.value || !row[config.value]) isRowValid = false;
            }
        });
        if (isRowValid) valid++; else invalid++;
    });
    return { valid, invalid, total: Object.keys(selectedRowIndices).length };
  }, [excelData, fieldConfig, selectedRowIndices, isImportMode]);

  const selectValidRowsOnly = () => {
    const newSelection = {};
    const requiredFields = ['name', 'tag_number'];
    excelData.forEach((row, idx) => {
        let isRowValid = true;
        requiredFields.forEach(field => {
            const config = fieldConfig[field];
            if (config.mode === 'COLUMN') {
                if (!config.value || !row[config.value]) isRowValid = false;
            }
        });
        if (isRowValid) newSelection[idx] = true;
    });
    setSelectedRowIndices(newSelection);
  };

  const fetchAssets = async () => { 
      try { 
          const res = await axios.get("/api/assets", getAuth()); 
          setAssets(res.data); 
          setCategoryList([...new Set([...categoryList, ...res.data.map(a => a.category).filter(Boolean)])].sort()); 
          return res.data; // Return data for the auto-select logic
      } catch (err) { return []; } 
  };
  
  const fetchDepartmentsAndUsers = async () => { try { const assetRes = await axios.get("/api/assets", getAuth()); const userRes = await axios.get("/api/users", getAuth()); setAllUsers(userRes.data); const assetDepts = assetRes.data.map(a => a.department).filter(Boolean); const userDepts = userRes.data.map(u => u.department).filter(Boolean); const combined = [...new Set([...deptList, ...assetDepts, ...userDepts])].sort(); setDeptList(combined); setFieldConfig(prev => ({...prev, department: { mode: 'FIXED', value: user.department || '' }})); } catch (err) { console.error(err); } };
  const fetchDocs = async (id) => { setIsLoadingDocs(true); try { const res = await axios.get(`/api/assets/${id}/documents?t=${Date.now()}`, getAuth()); setDocs(res.data); } catch(err){} finally { setIsLoadingDocs(false); } };
  const fetchPermits = async (id) => { setIsLoadingPermits(true); try { const res = await axios.get(`/api/permits/asset/${id}`, getAuth()); setPermits(res.data); } catch(err){} finally { setIsLoadingPermits(false); } };
  const fetchMaintenance = async (id) => { try { const res = await axios.get(`/api/assets/${id}/maintenance`, getAuth()); setMaintenanceList(res.data); } catch(err){} };
  
  const addListRow = (setter, list, template) => setter([...list, template]);
  const removeListRow = (setter, list, idx) => setter(list.filter((_, i) => i !== idx));
  const updateListRow = (setter, list, idx, field, val) => { const newList = [...list]; if (field) newList[idx][field] = val; else newList[idx].text = val; setter(newList); };

  const handleAddMaintenance = async (e) => {
      e.preventDefault();
      let days = 30;
      switch (maintForm.frequency_type) {
          case "Weekly": days = 7; break;
          case "Quarterly": days = 90; break;
          case "Yearly": days = 365; break;
          case "Custom": days = parseInt(maintForm.custom_days) || 0; break;
          default: days = 30;
      }
      const partsData = maintParts.filter(p => p.name.trim()).map(p => {
          let finalUnit = p.unit || "Nos.";
          if (p.unit === 'Other' && p.customUnit && p.customUnit.trim()) {
              finalUnit = p.customUnit.trim();
              if (!defaultUnits.includes(finalUnit) && !customUnits.includes(finalUnit)) {
                  const newCustoms = [...customUnits, finalUnit];
                  setCustomUnits(newCustoms);
                  localStorage.setItem("cmms_custom_units", JSON.stringify(newCustoms));
              }
          }
          return { name: p.name, qty: p.qty, unit: finalUnit };      });
      const tasksArray = maintTasks.filter(t => t.text.trim()).map(t => t.text);
      try {
          await axios.post(`/api/assets/${selectedAsset.id}/maintenance`, { ...maintForm, frequency_days: days, parts_required: JSON.stringify(partsData), checklist: JSON.stringify(tasksArray) }, getAuth());
          fetchMaintenance(selectedAsset.id);
          setMaintForm({ task_name: "", frequency_type: "Monthly", custom_days: "", last_maintenance_date: "" });
          setMaintParts([{ name: "", qty: "", unit: "Nos." }]); 
          setMaintTasks([{ text: "" }]);
          alert("Schedule Created Successfully!");
      } catch (err) { alert("Failed: " + (err.response?.data?.error || err.message)); }
  };

  const openPerformModal = (schedule) => { 
      setSelectedSchedule(schedule); 
      setPerformChecklist({}); 
      let initialParts = [{ name: "", qty: "", unit: "Nos." }];
      try {
          const parsed = JSON.parse(schedule.parts_required || "[]");
          if(Array.isArray(parsed) && parsed.length > 0) initialParts = parsed;
      } catch(e) {}
      setPerformPartsUsed(initialParts);
      setPerformForm({ remarks: "", perform_date: new Date().toISOString().split('T')[0] }); 
      setPerformMaintOpen(true); 
  };

  const submitPerformMaintenance = async (e) => {
      e.preventDefault();
      let checklist = [];
      try { checklist = typeof selectedSchedule.checklist === 'string' ? JSON.parse(selectedSchedule.checklist) : selectedSchedule.checklist; } catch(e) { checklist = []; }
      const completed = (checklist || []).filter(t => performChecklist[t]);
      let autoRemark = (checklist || []).length > 0 ? `Completed: ${completed.length}/${checklist.length} tasks.\n` : "";
      const finalRemark = (autoRemark + performForm.remarks).trim();
      
      // PROCESS PARTS AND UNITS
      const actualPartsUsed = performPartsUsed.filter(p => p.name.trim() !== "").map(p => {
          let finalUnit = p.unit || "Nos.";
          if (p.unit === 'Other' && p.customUnit && p.customUnit.trim()) {
              finalUnit = p.customUnit.trim();
              // Save new custom unit for next time
              if (!defaultUnits.includes(finalUnit) && !customUnits.includes(finalUnit)) {
                  const newCustoms = [...customUnits, finalUnit];
                  setCustomUnits(newCustoms);
                  localStorage.setItem("cmms_custom_units", JSON.stringify(newCustoms));
              }
          }
          return { name: p.name, qty: p.qty, unit: finalUnit };
      });

      try { 
          await axios.post(`/api/assets/maintenance/${selectedSchedule.id}/perform`, { ...performForm, parts_used: JSON.stringify(actualPartsUsed), remarks: finalRemark }, getAuth()); 
          alert("Maintenance Logged Successfully!"); 
          setPerformMaintOpen(false); 
          fetchMaintenance(selectedAsset.id); 
      } catch(err) { 
          // SHOW THE REAL AUTHORIZATION ERROR
          alert(err.response?.data?.error || "You are not authorized to perform this action."); 
      }
    };

  const handleDeleteMaintenance = async (itemId) => { if(!confirm("Delete?")) return; try { await axios.delete(`/api/assets/maintenance/${itemId}`, getAuth()); fetchMaintenance(selectedAsset.id); } catch(err) { alert("Failed"); } };
  const handleTogglePermitArray = (field, value) => { setPermitForm(prev => { const arr = prev[field]; return { ...prev, [field]: arr.includes(value) ? arr.filter(i => i !== value) : [...arr, value] }; }); };
  const handleIssuePermit = async (e) => { e.preventDefault(); if (!permitForm.receiver_department) { alert("Select Receiver Dept."); return; } let finalPPE = [...permitForm.ppe]; if(showOtherPPE && otherPPE.trim()) finalPPE.push(otherPPE.trim()); try { await axios.post("/api/permits", { ...permitForm, ppe: finalPPE, asset_id: selectedAsset.id }, getAuth()); setPermitModalOpen(false); fetchPermits(selectedAsset.id); alert("Permit Requested"); } catch (err) { alert("Failed: " + err.response?.data?.error); } };
  const fetchLibrary = async () => { try { const res = await axios.get("/api/assets/documents/library/all", getAuth()); setLibraryDocs(res.data); setLibraryOpen(true); } catch(err) {} };
  const handleLinkFile = async (doc) => { try { await axios.post(`/api/assets/${selectedAsset.id}/documents/link`, { source_doc_id: doc.id }, getAuth()); setLibraryOpen(false); fetchDocs(selectedAsset.id); } catch(err) {} };
  const handleViewDoc = async (doc) => { try { const response = await axios.get(`/api/assets/documents/${doc.id}/download`, { headers: { Authorization: `Bearer ${sessionStorage.getItem("token")}` }, responseType: 'blob' }); const url = window.URL.createObjectURL(new Blob([response.data], { type: response.headers['content-type'] })); const ext = doc.file_type.toLowerCase(); if (['pdf', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(ext)) { setPreviewDoc({ url, type: ext, name: doc.file_name }); } else { const link = document.createElement('a'); link.href = url; link.setAttribute('download', doc.file_name); document.body.appendChild(link); link.click(); } } catch (err) { alert("Failed"); } };
  const openUploadModal = () => { setUploadFile(null); setUploadVisibility('ALL'); setSelectedCustomUsers([]); setIsEditMode(false); setUploadOpen(true); };
  const openEditModal = (doc) => { setUploadFile(null); setUploadVisibility(doc.visibility || 'ALL'); setSelectedCustomUsers(doc.allowed_users || []); setIsEditMode(true); setEditingDocId(doc.id); setUploadOpen(true); };
  const handleUploadSubmit = async (e) => { e.preventDefault(); const payload = { visibility: uploadVisibility, allowed_users: uploadVisibility === 'CUSTOM' ? JSON.stringify(selectedCustomUsers) : null }; try { if (isEditMode) { await axios.put(`/api/assets/documents/${editingDocId}/visibility`, payload, getAuth()); alert("Permissions Updated Successfully!"); } else { if (!uploadFile) return; const formData = new FormData(); formData.append("file", uploadFile); formData.append("visibility", uploadVisibility); if(uploadVisibility === 'CUSTOM') formData.append("allowed_users", JSON.stringify(selectedCustomUsers)); await axios.post(`/api/assets/${selectedAsset.id}/documents`, formData, { headers: { ...getAuth().headers, "Content-Type": "multipart/form-data" }}); alert("Document Uploaded Successfully!"); } setUploadOpen(false); fetchDocs(selectedAsset.id); } catch (err) { alert("Operation Failed: " + (err.response?.data?.error || err.message)); } };
  const handleDeleteDoc = async (doc) => { if(!confirm("Are you sure?")) return; try { await axios.delete(`/api/assets/documents/${doc.id}`, getAuth()); fetchDocs(selectedAsset.id); } catch(err){ alert("Delete Failed: " + (err.response?.data?.error || err.message)); } };
  const handleDeleteAsset = async (id) => { if(confirm("Delete Asset?")) try { await axios.delete(`/api/assets/${id}`, getAuth()); fetchAssets(); setSelectedAsset(null); } catch(err){} };
  const handleFileUpload = (e) => { const file = e.target.files[0]; if (!file) return; e.target.value = null; const reader = new FileReader(); reader.onload = (evt) => { try { const bstr = evt.target.result; const wb = XLSX.read(bstr, { type: 'binary' }); const ws = wb.Sheets[wb.SheetNames[0]]; const data = XLSX.utils.sheet_to_json(ws, { defval: "" }); if (data.length > 0) { const headers = Object.keys(data[0]); setExcelHeaders(headers); setExcelData(data); const all = {}; data.forEach((_, i) => all[i] = true); setSelectedRowIndices(all); const newConfig = { ...fieldConfig }; const guess = (k) => headers.find(h => k.some(x => h.toLowerCase().includes(x))); if(guess(["name"])) newConfig.name = { mode: 'COLUMN', value: guess(["name"]) }; if(guess(["tag"])) newConfig.tag_number = { mode: 'COLUMN', value: guess(["tag"]) }; setFieldConfig(newConfig); const mapped = Object.values(newConfig).filter(c => c.mode === 'COLUMN').map(c => c.value); const avail = headers.filter(h => !mapped.includes(h)); const specs = {}; avail.forEach(h => specs[h] = { included: false, targetName: h }); setSpecMapping(specs); setImportMode(true); } } catch(err) { alert("Invalid File"); } }; reader.readAsBinaryString(file); };
  const updateConfig = (field, mode, value) => setFieldConfig(prev => ({ ...prev, [field]: { mode, value } }));
  const executeImport = async () => { setIsSubmitting(true); try { const getVal = (f, r) => fieldConfig[f].mode === 'COLUMN' ? r[fieldConfig[f].value] : (fieldConfig[f].value === 'OTHER' ? importCustomValues[f] : fieldConfig[f].value); const assetsToImport = excelData.filter((_, i) => selectedRowIndices[i]).map(row => ({ name: getVal('name', row), tag_number: getVal('tag_number', row), department: getVal('department', row), category: getVal('category', row), serial_number: getVal('serial_number', row), model: getVal('model', row), section: getVal('section', row), sub_section: getVal('sub_section', row), location: getVal('location', row), specs: {} })); const res = await axios.post("/api/assets/batch", { assets: assetsToImport }, getAuth()); alert(`Imported: ${res.data.success}`); setImportMode(false); fetchAssets(); fetchDepartmentsAndUsers(); } catch (err) { alert("Error"); } finally { setIsSubmitting(false); } };
  //const handleCreate = async (e) => { e.preventDefault(); try { await axios.post("/api/assets", { ...newAsset, department: newAsset.department === "OTHER" ? customDept : newAsset.department, category: newAsset.category === "OTHER" ? customCategory : newAsset.category }, getAuth()); setCreateOpen(false); fetchAssets(); fetchDepartmentsAndUsers(); } catch(err) {} };//-----uncomment this line to restore the previously working assets.jsx with the node.js backend.
//   const handleCreate = async (e) => { 
//       e.preventDefault(); 
//       try { 
//           // 1. Convert the manual specs into a clean object
//           const specsObject = {};
//           manualSpecs.forEach(spec => {
//               if (spec.key.trim() && spec.value.trim()) {
//                   specsObject[spec.key.trim()] = spec.value.trim();
//               }
//           });

//           // 2. Send the payload (NOW WITH SPECS INCLUDED!)
//           await axios.post("/api/assets", { 
//               ...newAsset, 
//               department: newAsset.department === "OTHER" ? customDept : newAsset.department, 
//               category: newAsset.category === "OTHER" ? customCategory : newAsset.category,
//               specs: specsObject 
//           }, getAuth()); 
          
//           setCreateOpen(false); 
//           fetchAssets(); 
//           fetchDepartmentsAndUsers(); 

//           // 3. Reset the form memory to blank!
//           setNewAsset({ name: "", model: "", tag_number: "", serial_number: "", department: "", location: "", category: "", section: "", sub_section: "" });
//           setManualSpecs([{ key: "", value: "" }]);
//           setCustomCategory("");
//           setCustomDept("");
//       } catch(err) {
//           alert("Creation failed: " + (err.response?.data?.error || err.message));
//       } 
//   };
const openCreateAssetModal = () => {
      setAssetModalMode('CREATE');
      setNewAsset({ name: "", model: "", tag_number: "", serial_number: "", department: "", location: "", category: "", section: "", sub_section: "" });
      setManualSpecs([{ key: "", value: "" }]);
      setCustomCategory(""); setCustomDept("");
      setCreateOpen(true);
  };

  const openEditAssetModal = () => {
      setAssetModalMode('EDIT');
      setNewAsset({ ...selectedAsset, department: selectedAsset.department || "", category: selectedAsset.category || "", model: selectedAsset.model || "", location: selectedAsset.location || "", section: selectedAsset.section || "", sub_section: selectedAsset.sub_section || "", serial_number: selectedAsset.serial_number || "" });
      const specs = selectedAsset.specs || {};
      const specsArray = Object.keys(specs).length > 0 ? Object.entries(specs).map(([key, value]) => ({ key, value })) : [{ key: "", value: "" }];
      setManualSpecs(specsArray);
      setCustomCategory(""); setCustomDept("");
      setCreateOpen(true);
  };

  const handleSubmitAsset = async (e) => { 
      e.preventDefault(); 
      try { 
          const specsObject = {};
          manualSpecs.forEach(spec => {
              if (spec.key.trim() && spec.value.trim()) specsObject[spec.key.trim()] = spec.value.trim();
          });

          const payload = { 
              ...newAsset, 
              // GUARANTEES IT NEVER SAVES BLANK AGAIN:
              department: newAsset.department === "OTHER" ? customDept : (newAsset.department || user.department), 
              category: newAsset.category === "OTHER" ? customCategory : newAsset.category,
              specs: specsObject 
          };

          if (assetModalMode === 'EDIT') {
              await axios.put(`/api/assets/${selectedAsset.id}`, payload, getAuth());
          } else {
              await axios.post("/api/assets", payload, getAuth());
          }
          
          setCreateOpen(false); 
          fetchAssets().then(data => {
              if (assetModalMode === 'EDIT' && data) {
                  const updated = data.find(a => a.id === selectedAsset.id);
                  if (updated) setSelectedAsset(updated);
              }
          }); 
          fetchDepartmentsAndUsers(); 

          setNewAsset({ name: "", model: "", tag_number: "", serial_number: "", department: "", location: "", category: "", section: "", sub_section: "" });
          setManualSpecs([{ key: "", value: "" }]);
          setCustomCategory(""); setCustomDept("");
      } catch(err) {
          alert("Operation failed: " + (err.response?.data?.error || err.message));
      } 
  };
  
  const ConfigRow = ({ label, field, options, isDropdown }) => { const conf = fieldConfig[field]; if (!conf) return null; return ( <div className="flex flex-col gap-1 mb-3 group"> <div className="flex justify-between items-center"> <span className={`text-[10px] font-bold uppercase transition-colors ${conf.mode === 'COLUMN' && conf.value ? 'text-green-400' : 'text-gray-400'}`}>{label}</span> <div className="flex bg-black/40 rounded border border-white/10 p-0.5 scale-90 origin-right"> <button onClick={() => updateConfig(field, 'COLUMN', '')} className={`text-[9px] px-2 py-0.5 rounded ${conf.mode === 'COLUMN' ? 'bg-cyan-600 text-white' : 'text-gray-500 hover:text-white'}`}>Excel</button> <button onClick={() => updateConfig(field, 'FIXED', '')} className={`text-[9px] px-2 py-0.5 rounded ${conf.mode === 'FIXED' ? 'bg-purple-600 text-white' : 'text-gray-500 hover:text-white'}`}>Manual</button> </div> </div> {conf.mode === 'COLUMN' ? ( <select className={`w-full bg-[#1a1a1a] border rounded p-1.5 text-xs outline-none transition-colors ${conf.value ? 'border-green-500/50 text-green-400' : 'border-white/10 text-gray-500'}`} value={conf.value} onChange={e => updateConfig(field, 'COLUMN', e.target.value)}> <option className="bg-[#1a1a1a]" value="">(Select Column)</option> {excelHeaders.map(h => <option key={h} className="bg-[#1a1a1a]" value={h}>{h}</option>)} </select> ) : ( <div className="space-y-2"> {isDropdown ? ( <select className="w-full bg-[#1a1a1a] border border-white/10 rounded p-1.5 text-xs text-purple-400 outline-none" value={conf.value} onChange={e => updateConfig(field, 'FIXED', e.target.value)}> <option className="bg-[#1a1a1a]" value="">(Select Fixed Value)</option> {options.map(o => <option key={o} className="bg-[#1a1a1a]" value={o}>{o}</option>)} <option value="OTHER" className="bg-[#1a1a1a] text-yellow-400 font-bold">+ OTHER</option> </select> ) : ( <input className="w-full bg-[#1a1a1a] border border-white/10 rounded p-1.5 text-xs text-purple-400 outline-none" placeholder={`Fixed ${label}...`} value={conf.value} onChange={e => updateConfig(field, 'FIXED', e.target.value)} /> )} {isDropdown && conf.value === 'OTHER' && ( <input className="w-full bg-yellow-900/20 border border-yellow-500/50 p-2 rounded text-yellow-200 text-xs" placeholder={`Type new ${label}...`} value={importCustomValues[field] || ""} onChange={e => setImportCustomValues(prev => ({...prev, [field]: e.target.value}))} /> )} </div> )} </div> ); };
  const addSpecRow = () => setManualSpecs([...manualSpecs, { key: "", value: "" }]);
  const updateSpecRow = (index, field, val) => { const newSpecs = [...manualSpecs]; newSpecs[index][field] = val; setManualSpecs(newSpecs); };
  const toggleSpec = (header) => setSpecMapping(prev => ({ ...prev, [header]: { ...prev[header], included: !prev[header].included } }));
  const updateSpecTargetName = (header, newName) => setSpecMapping(prev => ({ ...prev, [header]: { ...prev[header], targetName: newName } }));
  const addGlobalSpec = () => setGlobalSpecs([...globalSpecs, { key: "", value: "" }]);
  const updateGlobalSpec = (idx, field, val) => { const copy = [...globalSpecs]; copy[idx][field] = val; setGlobalSpecs(copy); };
  const toggleRowSelection = (idx) => setSelectedRowIndices(prev => ({ ...prev, [idx]: !prev[idx] }));
  const toggleAllRows = () => { const all = {}; if(Object.keys(selectedRowIndices).length !== excelData.length) excelData.forEach((_,i)=>all[i]=true); setSelectedRowIndices(all); };
  
  const CheckOption = ({ label, field, colorClass, icon: Icon }) => {
      const isSelected = permitForm[field].includes(label);
      const styles = { cyan: isSelected ? "bg-cyan-900/40 border-cyan-500 text-cyan-400" : "bg-[#0f0f0f] border-white/10 text-gray-400", red: isSelected ? "bg-red-900/40 border-red-500 text-red-400" : "bg-[#0f0f0f] border-white/10 text-gray-400", green: isSelected ? "bg-green-900/40 border-green-500 text-green-400" : "bg-[#0f0f0f] border-white/10 text-gray-400", blue: isSelected ? "bg-blue-900/40 border-blue-500 text-blue-400" : "bg-[#0f0f0f] border-white/10 text-gray-400" };
      return ( <div onClick={() => handleTogglePermitArray(field, label)} className={`cursor-pointer flex items-center gap-3 p-3 rounded-lg border transition-all ${styles[colorClass] || styles.cyan} hover:border-white/30`}> {isSelected ? <CheckSquare size={18} className="shrink-0"/> : <Square size={18} className="shrink-0 opacity-20"/>} <div className="flex items-center gap-2"> {Icon && <Icon size={16}/>} <span className="text-xs font-bold uppercase tracking-wide">{label}</span> </div> </div> );
  };

  const processedAssets = assets
    .filter(a => {
      const globalMatch = (a.name?.toLowerCase() || "").includes(search.toLowerCase()) || (a.tag_number?.toLowerCase() || "").includes(search.toLowerCase());
      const deptMatch = filterDept === "All" || a.department === filterDept;
      const tagMatch = (a.tag_number?.toLowerCase() || "").includes(colFilters.tag_number.toLowerCase());
      const nameMatch = (a.name?.toLowerCase() || "").includes(colFilters.name.toLowerCase());
      const secMatch = (a.section?.toLowerCase() || "").includes(colFilters.section.toLowerCase());
      const deptColMatch = (a.department?.toLowerCase() || "").includes(colFilters.department.toLowerCase());
      const catMatch = (a.category?.toLowerCase() || "").includes(colFilters.category.toLowerCase());
      return globalMatch && deptMatch && tagMatch && nameMatch && secMatch && deptColMatch && catMatch;
    })
    .sort((a, b) => {
      if (sortOption === "newest") return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      if (sortOption === "oldest") return new Date(a.created_at || 0) - new Date(b.created_at || 0);
      if (sortOption === "name_asc") return a.name.localeCompare(b.name);
      if (sortOption === "tag_asc") return (a.tag_number || "").localeCompare(b.tag_number || "");
      return 0;
    });

  return (
    <div className="p-6 max-w-[1800px] mx-auto animate-in fade-in h-[calc(100vh-80px)] flex flex-col">
      <div className="flex justify-between items-center mb-6">
          <div><h1 className="text-3xl font-bold text-white tracking-tight">ASSET DATABASE</h1></div>
          <div className="flex gap-3">
              {canImport && (<label className="flex items-center gap-2 px-4 py-2 bg-green-600/20 text-green-400 border border-green-500/30 rounded-lg cursor-pointer"><FileSpreadsheet size={18}/> IMPORT FROM EXCEL<input type="file" hidden accept=".xlsx" onChange={handleFileUpload} /></label>)}
              {canAdd && (<button onClick={openCreateAssetModal} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg shadow-lg"><Plus size={18}/> NEW ASSET</button>)}
          </div>
      </div>
      
      <div className="bg-[#121212] border border-white/10 rounded-xl p-3 mb-4 flex items-center gap-3 w-full max-w-full">
          <div className="flex items-center gap-2 bg-[#0a0a0a] border border-white/10 rounded-lg px-3 py-2 flex-1">
              <Search className="text-gray-500" size={18}/>
              <input className="bg-transparent text-white w-full outline-none placeholder-gray-600 text-sm" placeholder="Global Search..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex items-center gap-2 border-l border-white/10 pl-3">
              <Filter size={16} className="text-gray-500"/>
              <select className="bg-[#1a1a1a] text-gray-300 text-sm outline-none cursor-pointer hover:text-white border border-white/10 rounded px-2 py-1" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
                  <option value="All" className="bg-[#1a1a1a]">All Departments</option>
                  {deptList.map(d => <option key={d} value={d} className="bg-[#1a1a1a]">{d}</option>)}
              </select>
          </div>
          <div className="flex items-center gap-2 border-l border-white/10 pl-3">
              <ArrowUpDown size={16} className="text-gray-500"/>
              <select className="bg-[#1a1a1a] text-gray-300 text-sm outline-none cursor-pointer hover:text-white border border-white/10 rounded px-2 py-1" value={sortOption} onChange={e => setSortOption(e.target.value)}>
                  <option value="newest" className="bg-[#1a1a1a]">Newest First</option>
                  <option value="oldest" className="bg-[#1a1a1a]">Oldest First</option>
                  <option value="name_asc" className="bg-[#1a1a1a]">Name (A-Z)</option>
                  <option value="tag_asc" className="bg-[#1a1a1a]">Tag No (A-Z)</option>
              </select>
          </div>
      </div>

      <div className="flex-1 bg-[#0a0a0a] border border-white/10 rounded-2xl overflow-hidden shadow-2xl relative">
          <div className="overflow-auto h-full">
              <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#1a1a1a] z-10 shadow-sm">
                      <tr className="text-xs text-gray-500 uppercase font-bold border-b border-white/10">
                          <th className="p-4 w-12"></th>
                          <th className="p-4 min-w-[150px]">
                              <div className="flex flex-col gap-2"><span>TAG NO</span><input className="bg-[#0a0a0a] border border-white/10 rounded px-2 py-1 text-[10px] text-white font-normal outline-none focus:border-cyan-500" placeholder="Filter Tag..." value={colFilters.tag_number} onChange={e => setColFilters({...colFilters, tag_number: e.target.value})}/></div>
                          </th>
                          <th className="p-4 min-w-[200px]">
                              <div className="flex flex-col gap-2"><span>DESCRIPTION</span><input className="bg-[#0a0a0a] border border-white/10 rounded px-2 py-1 text-[10px] text-white font-normal outline-none focus:border-cyan-500" placeholder="Filter Name..." value={colFilters.name} onChange={e => setColFilters({...colFilters, name: e.target.value})}/></div>
                          </th>
                          <th className="p-4">
                              <div className="flex flex-col gap-2"><span>SECTION</span><input className="bg-[#0a0a0a] border border-white/10 rounded px-2 py-1 text-[10px] text-white font-normal outline-none focus:border-cyan-500" placeholder="Filter..." value={colFilters.section} onChange={e => setColFilters({...colFilters, section: e.target.value})}/></div>
                          </th>
                          <th className="p-4">
                              <div className="flex flex-col gap-2"><span>DEPARTMENT</span><input className="bg-[#0a0a0a] border border-white/10 rounded px-2 py-1 text-[10px] text-white font-normal outline-none focus:border-cyan-500" placeholder="Filter..." value={colFilters.department} onChange={e => setColFilters({...colFilters, department: e.target.value})}/></div>
                          </th>
                          <th className="p-4">
                              <div className="flex flex-col gap-2"><span>CATEGORY</span><input className="bg-[#0a0a0a] border border-white/10 rounded px-2 py-1 text-[10px] text-white font-normal outline-none focus:border-cyan-500" placeholder="Filter..." value={colFilters.category} onChange={e => setColFilters({...colFilters, category: e.target.value})}/></div>
                          </th>
                      </tr>
                  </thead>
                  <tbody className="text-sm text-gray-300">
                      {processedAssets.map(a => (
                          <tr key={a.id} onClick={() => setSelectedAsset(a)} className="border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors group">
                              <td className="p-4"><div className="w-2 h-2 rounded-full bg-gray-600 group-hover:bg-cyan-400 transition-colors"></div></td>
                              <td className="p-4 font-mono text-cyan-400">{a.tag_number}</td>
                              <td className="p-4"><div className="font-bold text-white">{a.name}</div><div className="text-xs text-gray-500">{a.model}</div></td>
                              <td className="p-4"><div className="text-white">{a.section}</div><div className="text-xs text-gray-500">{a.sub_section}</div></td>
                              <td className="p-4"><span className="bg-white/10 px-2 py-1 rounded text-xs">{a.department}</span></td>
                              <td className="p-4"><span className="text-xs border border-white/10 px-2 py-1 rounded text-gray-400">{a.category}</span></td>
                          </tr>
                      ))}
                  </tbody>
              </table>
          </div>
      </div>
      
      {/* REST OF MODALS */}
      {selectedAsset && (
        <>
          <div className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm" onClick={() => setSelectedAsset(null)}/>
          <div className="fixed top-0 right-0 h-full w-[600px] bg-[#121212] border-l border-white/10 z-[60] p-8 shadow-2xl overflow-auto animate-in slide-in-from-right duration-300">
            <div className="flex justify-between items-start mb-6">
                <div><h2 className="text-2xl font-bold text-white">{selectedAsset.name}</h2><div className="text-cyan-400 font-mono text-sm">{selectedAsset.tag_number}</div></div>
                <div className="flex gap-2">
                    {/* PRINT BUTTONS */}
                    <button onClick={() => setPrintMode('HISTORY')} className="p-2 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-lg hover:bg-blue-600/30" title="Print History Card">
                        <History size={20}/>
                    </button>
                    <button onClick={() => setPrintMode('RECORD')} className="p-2 bg-green-600/20 text-green-400 border border-green-500/30 rounded-lg hover:bg-green-600/30" title="Print Maintenance Record">
                        <ClipboardList size={20}/>
                    </button>
                    <button onClick={() => setSelectedAsset(null)} className="p-2 bg-white/5 rounded-full hover:bg-white/20"><X size={20}/></button>
                </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-6"><div className="bg-white/5 p-3 rounded border border-white/10"><div className="text-xs text-gray-500">Department</div><div className="text-white">{selectedAsset.department}</div></div><div className="bg-white/5 p-3 rounded border border-white/10"><div className="text-xs text-gray-500">Section</div><div className="text-white">{selectedAsset.section}</div></div><div className="bg-white/5 p-3 rounded border border-white/10"><div className="text-xs text-gray-500">Sub-Section</div><div className="text-white">{selectedAsset.sub_section}</div></div><div className="bg-white/5 p-3 rounded border border-white/10"><div className="text-xs text-gray-500">Make/Model</div><div className="text-white">{selectedAsset.model}</div></div><div className="bg-white/5 p-3 rounded border border-white/10"><div className="text-xs text-gray-500">Serial No (Mfg)</div><div className="text-white">{selectedAsset.serial_number}</div></div></div>
            
            {selectedAsset.specs && Object.keys(selectedAsset.specs || {}).length > 0 && (<div className="mb-8"><h3 className="font-bold text-white mb-2 flex items-center gap-2 border-b border-white/10 pb-2"><Settings size={16} className="text-purple-400"/> TECHNICAL SPECS</h3><div className="grid grid-cols-2 gap-2">{Object.entries(selectedAsset.specs).map(([key, val]) => (<div key={key} className="flex justify-between items-center bg-black/40 p-2 rounded border border-white/5"><span className="text-xs text-gray-500 uppercase">{key}</span><span className="text-sm text-cyan-400 font-mono text-right">{val}</span></div>))}</div></div>)}
            
            
            {/* <div className="mb-4 p-3 bg-red-900/20 border border-red-500/50 rounded text-xs font-mono text-gray-300">
                <div className="text-red-400 font-bold mb-1">🔍 PERMISSION DEBUGGER:</div>
                <div>1. User Dept: <span className="text-white">"{user?.department}"</span></div>
                <div>2. Asset Dept: <span className="text-white">"{selectedAsset?.department}"</span></div>
                <div>3. Has Edit Perm: <span className="text-white">{String(!!perms?.perm_edit_assets)}</span></div>
                <div>4. Has Delete Perm: <span className="text-white">{String(!!perms?.perm_delete_assets)}</span></div>
                <div className="mt-1 pt-1 border-t border-red-500/30 text-yellow-400">
                    Will Buttons Show? {String(canEdit(selectedAsset.department) || canDelete(selectedAsset.department))}
                </div>
            </div> */}
            
            
            {(canEdit(selectedAsset.department) || canDelete(selectedAsset.department)) && (
                <div className="flex gap-2 mb-8 border-b border-white/10 pb-6">
                    {canEdit(selectedAsset.department) && <button onClick={openEditAssetModal} className="flex-1 py-2 bg-blue-600/10 text-blue-500 border border-blue-500/30 rounded hover:bg-blue-600/20 transition-colors"><Edit2 size={16} className="inline mr-2"/> EDIT ASSET</button>}
                    {canDelete(selectedAsset.department) && <button onClick={() => handleDeleteAsset(selectedAsset.id)} className="flex-1 py-2 bg-red-600/10 text-red-500 border border-red-500/30 rounded hover:bg-red-600/20 transition-colors"><Trash2 size={16} className="inline mr-2"/> DELETE ASSET</button>}
                </div>
            )}
            
            <h3 className="font-bold text-white border-b border-white/10 pb-2 mb-4 flex items-center gap-2"><Wrench size={18} className="text-green-400"/> MAINTENANCE SCHEDULE</h3>
            {canAdd && (
                <form onSubmit={handleAddMaintenance} className="bg-white/5 p-3 rounded-lg border border-white/10 mb-4">
                    <div className="grid grid-cols-2 gap-2 mb-2">
                        <input className="bg-[#121212] border border-white/10 rounded p-2 text-xs text-white" placeholder="Job Title (e.g. Annual Service)" required value={maintForm.task_name} onChange={e=>setMaintForm({...maintForm, task_name: e.target.value})}/>
                        <select className="bg-[#121212] border border-white/10 rounded p-2 text-xs text-white" value={maintForm.frequency_type} onChange={e=>setMaintForm({...maintForm, frequency_type: e.target.value})}><option>Weekly</option><option>Monthly</option><option>Quarterly</option><option>Yearly</option><option>Custom</option></select>
                    </div>
                    {maintForm.frequency_type === 'Custom' && (<input type="number" min="1" max="1095" className="w-full bg-[#121212] border border-white/10 rounded p-2 text-xs text-white mb-2" placeholder="Days (1-1095)" required value={maintForm.custom_days} onChange={e=>setMaintForm({...maintForm, custom_days: e.target.value})}/>)}
                    <div className="mb-2">
                        <label className="text-[10px] text-gray-500 uppercase block mb-1">Last Performed Date:</label>
                        <input 
                            type="date" 
                            className="w-full bg-[#121212] border border-white/10 rounded p-2 text-xs text-white cursor-pointer hover:border-cyan-500 focus:border-cyan-500 outline-none" 
                            required 
                            value={maintForm.last_maintenance_date} 
                            onChange={e=>setMaintForm({...maintForm, last_maintenance_date: e.target.value})}
                            onClick={(e) => e.target.showPicker && e.target.showPicker()} 
                        />
                    </div>
                    <div className="mb-2"><div className="flex justify-between items-center mb-1"><label className="text-[10px] text-gray-500 uppercase">Tasks Checklist</label><button type="button" onClick={() => addListRow(setMaintTasks, maintTasks, {text: ""})} className="text-[10px] text-cyan-400 flex items-center gap-1 hover:text-white"><Plus size={12}/> Add Step</button></div><div className="space-y-1">{maintTasks.map((t, idx) => (<div key={idx} className="flex gap-2 items-center"><input className="flex-1 bg-[#121212] border border-white/10 rounded p-1.5 text-xs text-white placeholder-gray-600" placeholder={`Step ${idx+1}`} value={t.text} onChange={e => updateListRow(setMaintTasks, maintTasks, idx, null, e.target.value)} />{maintTasks.length > 1 && <button type="button" onClick={() => removeListRow(setMaintTasks, maintTasks, idx)} className="text-red-500 hover:text-red-400"><MinusCircle size={14}/></button>}</div>))}</div></div>
                    <div className="mb-2"> <div className="flex justify-between items-center mb-1"> <label className="text-[10px] text-gray-500 uppercase">Parts Required</label> <button type="button" onClick={() => addListRow(setMaintParts, maintParts, {name: "", qty: "", unit: "Nos."})} className="text-[10px] text-purple-400 flex items-center gap-1 hover:text-white"><Plus size={12}/> Add Part</button> </div> <div className="space-y-1"> {maintParts.map((p, idx) => ( <div key={idx} className="flex gap-2 items-center flex-wrap"> <input className="flex-1 bg-[#121212] border border-white/10 rounded p-1.5 text-xs text-white placeholder-gray-600" placeholder="Part Name" value={p.name} onChange={e => updateListRow(setMaintParts, maintParts, idx, 'name', e.target.value)} /> <input className="w-14 bg-[#121212] border border-white/10 rounded p-1.5 text-xs text-white placeholder-gray-600" placeholder="Qty" type="number" min="0.01" step="any" value={p.qty} onChange={e => updateListRow(setMaintParts, maintParts, idx, 'qty', e.target.value.replace('-', ''))} /> <select className="w-20 bg-[#121212] border border-white/10 rounded p-1.5 text-xs text-white focus:border-cyan-500 outline-none" value={p.unit || 'Nos.'} onChange={e => updateListRow(setMaintParts, maintParts, idx, 'unit', e.target.value)}> {defaultUnits.map(u => <option key={u} value={u}>{u}</option>)} {customUnits.map(u => <option key={u} value={u}>{u}</option>)} <option value="Other">+ Other</option> </select> {p.unit === 'Other' && ( <input className="w-20 bg-yellow-900/20 border border-yellow-500/50 rounded p-1.5 text-xs text-yellow-200 focus:border-yellow-400 outline-none placeholder-yellow-600/50" placeholder="Specify..." value={p.customUnit || ''} onChange={e => updateListRow(setMaintParts, maintParts, idx, 'customUnit', e.target.value)} autoFocus /> )} {maintParts.length > 1 && <button type="button" onClick={() => removeListRow(setMaintParts, maintParts, idx)} className="text-red-500 hover:text-red-400"><MinusCircle size={14}/></button>} </div> ))} </div> </div>
                    <button className="w-full bg-green-600/20 text-green-400 border border-green-500/30 py-2 rounded text-xs font-bold hover:bg-green-600/30 flex items-center justify-center gap-2"><Plus size={14}/> CREATE SCHEDULE</button>
                </form>
            )}
            
            <div className="space-y-2 mb-8">
                {maintenanceList.length === 0 ? <div className="text-xs text-gray-600 italic">No scheduled maintenance</div> : maintenanceList.map(item => {
                    // --- BULLETPROOF DATA PARSERS ---
                    let safeChecklist = [];
                    try { safeChecklist = Array.isArray(item.checklist) ? item.checklist : JSON.parse(item.checklist || "[]"); } catch(e) {}
                    if (!Array.isArray(safeChecklist)) safeChecklist = [];

                    let safeParts = [];
                    try { safeParts = Array.isArray(item.parts_required) ? item.parts_required : JSON.parse(item.parts_required || "[]"); } catch(e) {}
                    if (!Array.isArray(safeParts)) safeParts = [];

                    return (
                    <div key={item.id} className="bg-white/5 p-3 rounded border border-white/5 flex justify-between items-center group">
                        <div className="flex-1">
                            <div className="text-sm font-bold text-white mb-1">{item.task_name}</div>
                            {safeChecklist.length > 0 && (
                                <div className="mb-2">
                                    {safeChecklist.map((step, i) => (
                                        <div key={i} className="text-[10px] text-gray-400 flex items-center gap-1"><div className="w-1 h-1 bg-cyan-500 rounded-full"/> {step}</div>
                                    ))}
                                </div>
                            )}
                            <div className="text-[10px] text-gray-400 flex flex-wrap gap-2">
                                <span className="text-blue-400">Freq: {item.frequency_days} days</span>
                                <span className="text-orange-400">Next: {formatDisplayDate(item.next_due_date)}</span>
                            </div>
                            {safeParts.length > 0 && (
                                <div className="mt-1 flex items-start gap-2 text-[10px] text-gray-300 bg-black/20 p-1.5 rounded">
                                    <PackagePlus size={12} className="text-purple-400 mt-0.5"/> 
                                    <span>{safeParts.map(p => `${p.name} (${p.qty} ${p.unit || ''})`.trim()).join(', ')}</span>
                                </div>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            {canPerformMaint && <button onClick={() => openPerformModal(item)} className="bg-green-600 text-white p-1.5 rounded hover:bg-green-500" title="Mark Done"><CheckCircle2 size={16}/></button>}
                            {canAdd && <button onClick={() => handleDeleteMaintenance(item.id)} className="text-red-400 hover:text-white p-1.5"><Trash2 size={16}/></button>}
                        </div>
                    </div>
                )})}
            </div>

            <h3 className="font-bold text-white border-b border-white/10 pb-2 mb-4 flex items-center gap-2"><FileText size={18} className="text-yellow-400"/> DOCUMENTS</h3>
            {canUpload && (
                <div className="grid grid-cols-2 gap-3 mb-4">
                    <button onClick={openUploadModal} className="flex items-center justify-center gap-2 bg-blue-600/20 border border-blue-500/30 hover:bg-blue-600/30 text-blue-400 py-3 rounded-lg font-bold cursor-pointer transition-all">
                        <Upload size={16}/> UPLOAD NEW
                    </button>
                    <button onClick={fetchLibrary} className="flex items-center justify-center gap-2 bg-purple-600/20 border border-purple-500/30 hover:bg-purple-600/30 text-purple-400 py-3 rounded-lg font-bold transition-all">
                        <Link size={16}/> FROM LIBRARY
                    </button>
                </div>
            )}
            <div className="space-y-2 mb-8">{docs.map(doc => (
                <div key={doc.id} className="bg-white/5 p-3 rounded border border-white/5 flex justify-between items-center group">
                    <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleViewDoc(doc)}>
                        <FileText size={16} className="text-gray-400"/>
                        <div className="truncate w-40 text-sm text-gray-200 hover:text-cyan-400 underline decoration-dotted">{doc.file_name}</div>
                        {doc.visibility === 'ADMIN' && <Lock size={12} className="text-red-500" title="Admin Only"/>}
                        {doc.visibility === 'DEPT' && <Building2 size={12} className="text-blue-500" title="Dept Only"/>}
                        {doc.visibility === 'CUSTOM' && <UserCheck size={12} className="text-yellow-500" title="Specific Users"/>}
                    </div>
                    <div className="flex gap-2">
                        {(isSuper || Number(doc.uploaded_by) === user.id) && (
                            <button onClick={() => openEditModal(doc)} className="text-yellow-400 hover:text-yellow-200" title="Edit Permissions"><Settings size={16}/></button>
                        )}
                        <button onClick={() => handleViewDoc(doc)} className="text-cyan-400 hover:text-white"><Eye size={16}/></button>
                        {(isSuper || Number(doc.uploaded_by) === user.id || canEdit(selectedAsset.department)) && 
                            <button onClick={() => handleDeleteDoc(doc)} className="text-red-400 hover:text-red-200"><Trash2 size={16}/></button>
                        }
                    </div>
                </div>
            ))}</div>
            
            <h3 className="font-bold text-white border-b border-white/10 pb-2 mb-4 flex items-center gap-2"><Shield size={18} className="text-orange-500"/> PERMITS</h3>
            {canRequest && (<button onClick={() => setPermitModalOpen(true)} className="w-full mb-4 flex items-center justify-center gap-2 bg-gradient-to-r from-orange-600 to-red-600 text-white py-3 rounded-lg font-bold shadow-lg hover:opacity-90 transition-all"><Shield size={16}/> ISSUE NEW PERMIT</button>)}
            <div className="space-y-2">{permits.map(p => (<div key={p.id} className="bg-white/5 p-3 rounded border border-white/10 text-sm text-gray-300">{p.description} <span className="text-orange-400">({p.status})</span></div>))}</div>
          </div>
        </>
      )}

      {/* --- PERFORM MAINTENANCE MODAL (UPDATED WITH DYNAMIC PARTS LIST) --- */}
      {isPerformMaintOpen && selectedSchedule && (
          <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
              <div className="bg-[#1a1a1a] p-6 rounded-xl border border-white/20 w-[500px] shadow-2xl overflow-y-auto max-h-[90vh]">
                  <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                      <CheckCircle2 className="text-green-500"/> Perform Maintenance
                  </h3>
                  
                  <form onSubmit={submitPerformMaintenance} className="space-y-4">
                      <div className="bg-white/5 p-3 rounded border border-white/10">
                          <div className="text-xs text-gray-500 uppercase font-bold">Task</div>
                          <div className="text-white font-bold">{selectedSchedule.task_name}</div>
                      </div>

                      {safeParse(selectedSchedule.checklist).length > 0 && (
                        <div>
                            <label className="text-xs text-gray-500 uppercase font-bold mb-2 block">Checklist</label>
                            <div className="space-y-2 bg-black/30 p-3 rounded border border-white/10 max-h-40 overflow-y-auto custom-scrollbar">
                                {safeParse(selectedSchedule.checklist).map((step, idx) => (
                                    <label key={idx} className="flex items-center gap-3 cursor-pointer hover:bg-white/5 p-1 rounded">
                                        <input 
                                            type="checkbox" 
                                            className="w-4 h-4 rounded border-gray-600 bg-[#121212] text-green-500 focus:ring-green-500"
                                            checked={!!performChecklist[step]}
                                            onChange={e => setPerformChecklist(prev => ({...prev, [step]: e.target.checked}))}
                                        />
                                        <span className="text-sm text-gray-300">{step}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                )}

                      <div>
                          <label className="text-xs text-gray-500 uppercase font-bold mb-1 block">Completion Date</label>
                          <input 
                              type="date" 
                              required
                              max={new Date().toISOString().split('T')[0]}
                              className="w-full bg-[#0a0a0a] border border-white/10 rounded p-2 text-white text-sm focus:border-green-500 outline-none"
                              value={performForm.perform_date}
                              onChange={e => setPerformForm({...performForm, perform_date: e.target.value})}
                              onClick={(e) => e.target.showPicker && e.target.showPicker()}
                          />
                      </div>

                      {/* --- UPDATED PARTS SECTION --- */}
                      <div>
                          <div className="flex justify-between items-center mb-1">
                              <label className="text-xs text-gray-500 uppercase font-bold">Parts Used</label>
                              <button type="button" onClick={() => addListRow(setPerformPartsUsed, performPartsUsed, {name: "", qty: "", unit: "Nos."})} className="text-[10px] text-purple-400 flex items-center gap-1 hover:text-white">
                                  <Plus size={12}/> Add Part
                              </button>
                          </div>
                          <div className="space-y-1">
                              {performPartsUsed.map((p, idx) => (
                                  <div key={idx} className="flex gap-2 items-center flex-wrap">
                                      <input 
                                          className="flex-1 bg-[#0a0a0a] border border-white/10 rounded p-1.5 text-xs text-white placeholder-gray-600 focus:border-purple-500 outline-none min-w-[120px]" 
                                          placeholder="Part Name" 
                                          value={p.name} 
                                          onChange={e => updateListRow(setPerformPartsUsed, performPartsUsed, idx, 'name', e.target.value)} 
                                      />
                                      {/* QTY is now strictly positive, decimals allowed */}
                                      <input 
                                          className="w-16 bg-[#0a0a0a] border border-white/10 rounded p-1.5 text-xs text-white placeholder-gray-600 focus:border-purple-500 outline-none" 
                                          placeholder="Qty" 
                                          type="number" 
                                          min="0.01" 
                                          step="any"
                                          value={p.qty} 
                                          onChange={e => updateListRow(setPerformPartsUsed, performPartsUsed, idx, 'qty', e.target.value.replace('-', ''))}
                                      />
                                      {/* UNIT DROPDOWN */}
                                      <select
                                          className="w-20 bg-[#0a0a0a] border border-white/10 rounded p-1.5 text-xs text-white focus:border-purple-500 outline-none"
                                          value={p.unit || 'Nos.'}
                                          onChange={e => updateListRow(setPerformPartsUsed, performPartsUsed, idx, 'unit', e.target.value)}
                                      >
                                          {defaultUnits.map(u => <option key={u} value={u}>{u}</option>)}
                                          {customUnits.map(u => <option key={u} value={u}>{u}</option>)}
                                          <option value="Other">+ Other</option>
                                      </select>

                                      {/* SHOW TEXT INPUT IF 'OTHER' IS SELECTED */}
                                      {p.unit === 'Other' && (
                                          <input 
                                              className="w-20 bg-yellow-900/20 border border-yellow-500/50 rounded p-1.5 text-xs text-yellow-200 focus:border-yellow-400 outline-none placeholder-yellow-600/50" 
                                              placeholder="Specify..." 
                                              value={p.customUnit || ''} 
                                              onChange={e => updateListRow(setPerformPartsUsed, performPartsUsed, idx, 'customUnit', e.target.value)} 
                                              autoFocus
                                          />
                                      )}

                                      {performPartsUsed.length > 0 && (
                                          <button type="button" onClick={() => removeListRow(setPerformPartsUsed, performPartsUsed, idx)} className="text-red-500 hover:text-red-400">
                                              <MinusCircle size={14}/>
                                          </button>
                                      )}
                                  </div>
                              ))}
                              {performPartsUsed.length === 0 && (
                                  <div className="text-[10px] text-gray-600 italic p-1">No parts used (Click 'Add Part' to add)</div>
                              )}
                          </div>
                      </div>

                      <div>
                          <label className="text-xs text-gray-500 uppercase font-bold mb-1 block">Remarks / Notes</label>
                          <textarea 
                              className="w-full bg-[#0a0a0a] border border-white/10 rounded p-2 text-white text-sm focus:border-green-500 outline-none h-20 resize-none"
                              placeholder="Any observations..."
                              value={performForm.remarks}
                              onChange={e => setPerformForm({...performForm, remarks: e.target.value})}
                          />
                      </div>

                      <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                          <button type="button" onClick={() => setPerformMaintOpen(false)} className="px-4 py-2 text-gray-400 hover:text-white text-sm font-bold">Cancel</button>
                          <button className="px-6 py-2 bg-green-600 hover:bg-green-500 text-white rounded font-bold text-sm shadow-lg flex items-center gap-2">
                              <CheckCircle2 size={16}/> Complete Job
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* --- PERMIT MODAL --- */}
      {isPermitModalOpen && (
        <div className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto">
            <div className="bg-[#121212] w-full max-w-5xl rounded-xl border border-orange-500/30 shadow-2xl my-auto animate-in zoom-in-95">
                <div className="bg-gradient-to-r from-[#1a1a1a] to-[#0f0f0f] p-6 border-b border-orange-500/30 flex justify-between items-start rounded-t-xl">
                    <div><div className="flex items-center gap-3 text-orange-500 mb-1"><Shield size={24} className="fill-current"/><h2 className="text-2xl font-bold tracking-tight">PERMIT TO WORK (PTW)</h2></div><div className="text-xs text-gray-400 font-mono tracking-wider">ASSET: <span className="text-white">{selectedAsset?.tag_number}</span> | <span className="text-white">{selectedAsset?.name}</span></div></div>
                    <button onClick={() => setPermitModalOpen(false)} className="text-gray-500 hover:text-white"><X size={24}/></button>
                </div>
                <form onSubmit={handleIssuePermit} className="p-8 space-y-8">
                    <div className="grid grid-cols-2 gap-4 bg-white/5 p-4 rounded-xl border border-white/10">
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Issuer Name (You)</label>
                            <div className="bg-black/30 p-3 rounded-lg border border-white/10 text-white font-bold flex items-center gap-2">
                                <User size={14} className="text-gray-400"/> {user.full_name || user.username}
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Issuer Department</label>
                            <div className="bg-black/30 p-3 rounded-lg border border-white/10 text-white font-bold flex items-center gap-2">
                                <Briefcase size={14} className="text-gray-400"/> {user.department || "General"}
                            </div>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="space-y-4">
                            <div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Receiver Department *</label>
                            <select className="w-full bg-[#0a0a0a] border border-orange-500/50 rounded-lg p-3 text-white text-sm font-bold focus:border-orange-400 outline-none" required value={permitForm.receiver_department} onChange={e => setPermitForm({...permitForm, receiver_department: e.target.value})}>
                                <option value="" className="text-gray-500">Select Department...</option>
                                {/* Dynamic Dept List */}
                                {deptList.filter(d => d !== user.department).map(d => <option key={d} value={d}>{d}</option>)}
                            </select></div>
                            <div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Description of Work</label><textarea className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-4 text-white text-sm focus:border-orange-500 outline-none h-32 resize-none" placeholder="What work needs to be done?" required value={permitForm.description} onChange={e => setPermitForm({...permitForm, description: e.target.value})}></textarea></div>
                            <div className="grid grid-cols-2 gap-4"><div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Receiver (Technician)</label><input className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white text-sm focus:border-orange-500 outline-none" required value={permitForm.receiver_name} onChange={e => setPermitForm({...permitForm, receiver_name: e.target.value})}/></div><div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Priority</label><select className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white text-sm focus:border-orange-500 outline-none" value={permitForm.priority} onChange={e => setPermitForm({...permitForm, priority: e.target.value})}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></div></div>
                        </div>
                        <div className="bg-[#1a1a1a] p-6 rounded-xl border border-white/5 space-y-4">
                            <h3 className="text-orange-400 font-bold text-sm flex items-center gap-2"><Clock size={16}/> PERMIT VALIDITY</h3>
                            <div><label className="text-xs text-gray-500 mb-1 block">VALID FROM</label><input type="datetime-local" className="w-full bg-[#0a0a0a] border border-white/10 rounded p-2 text-white text-sm focus:border-orange-500 cursor-pointer" required value={permitForm.valid_from} onChange={e => setPermitForm({...permitForm, valid_from: e.target.value})} onClick={(e) => e.target.showPicker && e.target.showPicker()}/></div>
                            <div><label className="text-xs text-gray-500 mb-1 block">VALID TO</label><input type="datetime-local" className="w-full bg-[#0a0a0a] border border-white/10 rounded p-2 text-white text-sm focus:border-orange-500 cursor-pointer" required value={permitForm.valid_to} onChange={e => setPermitForm({...permitForm, valid_to: e.target.value})} onClick={(e) => e.target.showPicker && e.target.showPicker()}/></div>
                        </div>
                    </div>
                    <div><h3 className="text-sm font-bold text-cyan-400 mb-3 flex items-center gap-2"><CheckSquare size={16}/> NATURE OF WORK</h3><div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[{label: "Hot Work", icon: Flame}, {label: "Height Work", icon: ArrowRight}, {label: "Confined Space", icon: Box}, {label: "Electrical Work", icon: Zap}, {label: "Excavation", icon: AlertOctagon}, {label: "Lifting", icon: ArrowRight}, {label: "Chemical Handling", icon: FlaskConical}, {label: "Mechanical Work", icon: Settings}].map(item => (<CheckOption key={item.label} field="nature_of_work" label={item.label} colorClass="cyan" icon={item.icon || null} />))}</div></div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8"><div className="bg-red-900/5 border border-red-500/20 p-6 rounded-xl"><h3 className="text-red-400 font-bold text-sm mb-4 flex items-center gap-2"><AlertTriangle size={16}/> IDENTIFIED HAZARDS</h3><div className="grid grid-cols-2 gap-2">{["Flammable Gas", "Toxic Fumes", "High Pressure", "Live Voltage", "Moving Parts", "Heavy Lift", "Heat Stress", "Fall Hazard"].map(item => (<CheckOption key={item} field="hazards" label={item} colorClass="red" />))}</div></div><div className="bg-green-900/5 border border-green-500/20 p-6 rounded-xl"><h3 className="text-green-400 font-bold text-sm mb-4 flex items-center gap-2"><Lock size={16}/> CONTROLS & ISOLATION</h3><div className="grid grid-cols-2 gap-2">{["Isolation", "LOTO Applied", "Area Barricaded", "Fire Extinguisher", "Standby Person", "Gas Test", "Ventilation", "Permit Displayed"].map(item => (<CheckOption key={item} field="controls" label={item} colorClass="green" />))}</div></div></div>
                    <div className="bg-blue-900/5 border border-blue-500/20 p-6 rounded-xl"><h3 className="text-blue-400 font-bold text-sm mb-4 flex items-center gap-2"><HardHat size={16}/> PERSONAL PROTECTIVE EQUIPMENT (PPE)</h3><div className="flex flex-wrap gap-2 mb-3">{["Helmet", "Safety Shoes", "Gloves", "Goggles", "Safety Harness", "Ear Protection", "Face Shield", "Respirator"].map(item => (<div key={item} onClick={() => handleTogglePermitArray('ppe', item)} className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold border transition-all ${permitForm.ppe.includes(item) ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-900/50' : 'bg-[#0a0a0a] text-gray-400 border-white/10 hover:border-white/30'}`}>{item}</div>))}</div><div className="flex items-center gap-2 mt-2"><div onClick={() => setShowOtherPPE(!showOtherPPE)} className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold border transition-all ${showOtherPPE ? 'bg-blue-600 text-white border-blue-500' : 'bg-[#0a0a0a] text-gray-400 border-white/10 hover:border-white/30'}`}>OTHER</div>{showOtherPPE && (<input className="bg-[#0a0a0a] border border-blue-500/50 text-white text-xs p-2 rounded-lg outline-none w-48 animate-in fade-in" placeholder="Specify Other PPE..." value={otherPPE} onChange={e => setOtherPPE(e.target.value)} autoFocus />)}</div></div>
                    <div className="flex justify-end gap-4 pt-6 border-t border-white/10"><button type="button" onClick={() => setPermitModalOpen(false)} className="px-6 py-3 rounded-lg font-bold text-gray-400 hover:text-white hover:bg-white/5 transition-all">CANCEL</button><button className="px-8 py-3 rounded-lg font-bold text-white bg-gradient-to-r from-orange-600 to-red-600 shadow-lg hover:opacity-90 flex items-center gap-2"><FileText size={18}/> REQUEST PERMIT</button></div>
                </form>
            </div>
        </div>
      )}

      {/* --- UPLOAD & EDIT DOCUMENT MODAL --- */}
      {isUploadOpen && (
          <div className="fixed inset-0 bg-black/80 z-[80] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
              <div className="bg-[#1a1a1a] p-6 rounded-xl border border-white/20 w-[400px] shadow-2xl max-h-[90vh] overflow-y-auto">
                  <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                      {isEditMode ? <Settings className="text-yellow-400"/> : <Upload className="text-blue-400"/>} 
                      {isEditMode ? "Edit Visibility" : "Upload Document"}
                  </h3>
                  <form onSubmit={handleUploadSubmit} className="space-y-4">
                      {!isEditMode && (
                          <div className="bg-black/30 p-4 rounded-lg border border-white/10 text-center cursor-pointer hover:bg-white/5 transition-colors relative">
                              <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => setUploadFile(e.target.files[0])} required />
                              <div className="text-gray-400 flex flex-col items-center">
                                  {uploadFile ? <CheckCircle2 className="text-green-500 mb-2" size={24}/> : <Upload className="mb-2" size={24}/>}
                                  <span className="text-xs font-bold">{uploadFile ? uploadFile.name : "Click to Select File"}</span>
                              </div>
                          </div>
                      )}
                      <div>
                          <label className="text-xs text-gray-500 uppercase font-bold mb-2 block">Who can view this?</label>
                          <div className="space-y-2">
                              <div onClick={() => setUploadVisibility("ALL")} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${uploadVisibility === 'ALL' ? 'bg-green-900/20 border-green-500' : 'bg-white/5 border-white/10'}`}>
                                  <Globe size={18} className={uploadVisibility === 'ALL' ? "text-green-400" : "text-gray-500"}/>
                                  <div><div className="text-sm font-bold text-white">Everyone</div><div className="text-[10px] text-gray-500">Visible to all users</div></div>
                              </div>
                              <div onClick={() => setUploadVisibility("DEPT")} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${uploadVisibility === 'DEPT' ? 'bg-blue-900/20 border-blue-500' : 'bg-white/5 border-white/10'}`}>
                                  <Building2 size={18} className={uploadVisibility === 'DEPT' ? "text-blue-400" : "text-gray-500"}/>
                                  <div><div className="text-sm font-bold text-white">My Department Only</div><div className="text-[10px] text-gray-500">Restricted to {user.department}</div></div>
                              </div>
                              <div onClick={() => setUploadVisibility("CUSTOM")} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${uploadVisibility === 'CUSTOM' ? 'bg-yellow-900/20 border-yellow-500' : 'bg-white/5 border-white/10'}`}>
                                  <UserCheck size={18} className={uploadVisibility === 'CUSTOM' ? "text-yellow-400" : "text-gray-500"}/>
                                  <div><div className="text-sm font-bold text-white">Custom Users</div><div className="text-[10px] text-gray-500">Select specific people</div></div>
                              </div>
                          </div>
                      </div>
                      {uploadVisibility === 'CUSTOM' && (
                          <div className="bg-black/30 p-3 rounded-lg border border-white/10 max-h-40 overflow-y-auto custom-scrollbar">
                              <label className="text-[10px] text-gray-500 uppercase font-bold mb-2 block">Select Allowed Users</label>
                              <div className="space-y-1">
                                  {allUsers.map(u => (
                                      <div key={u.id} onClick={() => setSelectedCustomUsers(prev => prev.includes(u.id) ? prev.filter(id => id !== u.id) : [...prev, u.id])} className={`flex items-center gap-2 p-2 rounded cursor-pointer ${selectedCustomUsers.includes(u.id) ? 'bg-yellow-900/30' : 'hover:bg-white/5'}`}>
                                          {selectedCustomUsers.includes(u.id) ? <CheckSquare size={14} className="text-yellow-400"/> : <Square size={14} className="text-gray-600"/>}
                                          <span className={`text-xs ${selectedCustomUsers.includes(u.id) ? 'text-white font-bold' : 'text-gray-400'}`}>{u.full_name} ({u.role})</span>
                                      </div>
                                  ))}
                              </div>
                          </div>
                      )}
                      <div className="flex justify-end gap-2 mt-4">
                          <button type="button" onClick={() => {setUploadOpen(false); setUploadFile(null);}} className="px-4 py-2 text-gray-400 hover:text-white">Cancel</button>
                          <button className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold shadow-lg">{isEditMode ? "Save Changes" : "Upload"}</button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* --- PREVIEW MODAL --- */}
      {previewDoc && (
          <div className="fixed inset-0 bg-black/90 z-[90] flex flex-col p-4 backdrop-blur-md animate-in fade-in">
              <div className="flex justify-between items-center mb-4 text-white">
                  <div className="flex items-center gap-2"><FileText size={20}/> <span className="font-bold">{previewDoc.name}</span></div>
                  <button onClick={() => setPreviewDoc(null)} className="p-2 bg-white/10 rounded-full hover:bg-white/20"><X size={24}/></button>
              </div>
              <div className="flex-1 bg-[#1a1a1a] rounded-xl overflow-hidden border border-white/20 flex items-center justify-center relative">
                  {previewDoc.type === 'pdf' ? <iframe src={previewDoc.url} className="w-full h-full" title="PDF Preview"></iframe> : <img src={previewDoc.url} alt="Doc" className="max-w-full max-h-full object-contain"/>}
              </div>
          </div>
      )}

      {/* --- LIBRARY MODAL --- */}
      {isLibraryOpen && (
          <div className="fixed inset-0 bg-black/80 z-[80] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
              <div className="bg-[#1a1a1a] w-full max-w-4xl h-[80vh] rounded-2xl border border-white/20 shadow-2xl flex flex-col">
                  <div className="p-6 border-b border-white/10 flex justify-between items-center">
                      <h2 className="text-xl font-bold text-white flex items-center gap-2"><BookOpen className="text-purple-400"/> DOCUMENT LIBRARY</h2>
                      <button onClick={() => setLibraryOpen(false)} className="text-gray-500 hover:text-white"><X size={24}/></button>
                  </div>
                  <div className="p-4 border-b border-white/10">
                      <div className="bg-black/30 border border-white/10 rounded-lg p-3 flex items-center gap-3">
                          <Search className="text-gray-500" size={18}/>
                          <input className="bg-transparent text-white w-full outline-none placeholder-gray-600 text-sm" placeholder="Search library..." value={librarySearch} onChange={e => setLibrarySearch(e.target.value)} />
                      </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                          {libraryDocs.filter(d => d.file_name.toLowerCase().includes(librarySearch.toLowerCase())).map(doc => (
                              <div key={doc.id} onClick={() => handleLinkFile(doc)} className="bg-white/5 border border-white/10 p-4 rounded-xl hover:bg-white/10 hover:border-cyan-500 transition-all cursor-pointer group flex flex-col items-center text-center gap-3">
                                  <div className="w-12 h-12 bg-black/40 rounded-lg flex items-center justify-center text-gray-400 group-hover:text-cyan-400"><FileText size={24}/></div>
                                  <div className="w-full truncate text-sm font-bold text-gray-300 group-hover:text-white">{doc.file_name}</div>
                                  <div className="text-[10px] text-gray-500 uppercase">{doc.file_type} FILE</div>
                              </div>
                          ))}
                      </div>
                  </div>
              </div>
          </div>
      )}
      
      {/* --- PRINT MODAL --- */}
      {printMode && selectedAsset && (
          <AssetPrintModal 
              asset={selectedAsset} 
              maintenance={maintenanceList} 
              permits={permits}
              type={printMode}
              onClose={() => setPrintMode(null)}
          />
      )}

      {/* --- IMPORT MODAL --- */}
      {isImportMode && (
          <div className="absolute inset-0 bg-[#050b14] z-50 flex flex-col p-4 animate-in fade-in h-screen overflow-hidden">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-white/10">
                  <h1 className="text-xl font-bold text-white flex items-center gap-2"><Wand2 className="text-green-400"/> IMPORT WIZARD</h1>
                  <div className="flex gap-4 text-[10px] mt-1 font-mono">
                      <span className="text-gray-400">Total Rows: <span className="text-white">{validationStats.total}</span></span>
                      <span className="text-green-500">Ready: {validationStats.valid}</span>
                      <span className="text-red-500">Invalid: {validationStats.invalid}</span>
                  </div>
                  <div className="flex gap-2">
                      <button onClick={selectValidRowsOnly} className="px-3 py-2 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded text-xs font-bold hover:bg-blue-600/30">Select Valid Only</button>
                      <button onClick={() => setImportMode(false)} className="px-4 py-2 bg-gray-800 rounded text-xs font-bold text-white hover:bg-gray-700">CANCEL</button>
                      <button onClick={executeImport} disabled={isSubmitting || validationStats.valid === 0} className={`px-4 py-2 rounded text-xs font-bold text-white flex items-center gap-2 ${isSubmitting || validationStats.valid === 0 ? 'bg-gray-600' : 'bg-green-600 hover:bg-green-500'}`}>{isSubmitting ? <Loader2 size={14} className="animate-spin"/> : <Check size={14}/>} {isSubmitting ? "IMPORTING..." : `IMPORT ${validationStats.valid} ROWS`}</button>
                  </div>
              </div>
              
              <div className="flex-1 flex gap-4 overflow-hidden">
                  <div className="w-[300px] flex flex-col gap-3 overflow-y-auto pr-2 custom-scrollbar pb-10">
                      <div className="bg-[#121212] p-3 rounded-lg border border-white/10 hover:border-cyan-500/30 transition-colors">
                          <h3 className="text-xs font-bold text-cyan-400 mb-2 flex items-center gap-2 border-b border-white/5 pb-2"><Tag size={12}/> CORE FIELDS (Required)</h3>
                          <ConfigRow label="Asset Name *" field="name" />
                          <ConfigRow label="Tag No (Unique) *" field="tag_number" />
                          <ConfigRow label="Serial (Mfg)" field="serial_number" />
                          <ConfigRow label="Model/Make" field="model" />
                      </div>
                      <div className="bg-[#121212] p-3 rounded-lg border border-white/10 hover:border-purple-500/30 transition-colors">
                          <h3 className="text-xs font-bold text-purple-400 mb-2 flex items-center gap-2 border-b border-white/5 pb-2"><Layers size={12}/> CLASSIFICATION</h3>
                          <ConfigRow label="Category" field="category" isDropdown options={categoryList} />
                          <ConfigRow label="Department" field="department" isDropdown options={deptList} />
                      </div>
                      <div className="bg-[#121212] p-3 rounded-lg border border-white/10 hover:border-yellow-500/30 transition-colors">
                          <h3 className="text-xs font-bold text-yellow-400 mb-2 flex items-center gap-2 border-b border-white/5 pb-2"><MapPin size={12}/> LOCATION</h3>
                          <ConfigRow label="Section" field="section" />
                          <ConfigRow label="Sub-Section" field="sub_section" />
                          <ConfigRow label="Location" field="location" />
                      </div>
                      <div className="bg-[#121212] p-3 rounded-lg border border-white/10 flex-1 hover:border-pink-500/30 transition-colors"><h3 className="text-xs font-bold text-pink-400 mb-2 flex items-center gap-2 border-b border-white/5 pb-2"><Settings size={12}/> TECH SPECS</h3><div className="space-y-2">{Object.keys(specMapping).map(h => (<div key={h} className={`p-2 rounded border transition-all ${specMapping[h].included ? 'bg-pink-900/20 border-pink-500/50' : 'bg-black/30 border-white/5'}`}><div className="flex items-center gap-2 mb-1"><button onClick={() => toggleSpec(h)} className={`w-3 h-3 rounded border flex items-center justify-center ${specMapping[h].included ? 'bg-pink-500 border-pink-500' : 'border-gray-600'}`}>{specMapping[h].included && <Check size={8} className="text-white"/>}</button><span className="text-[10px] text-gray-300 truncate w-40" title={h}>{h}</span></div>{specMapping[h].included && (<input className="w-full bg-[#1a1a1a] border border-white/10 rounded px-1.5 py-1 text-[10px] text-white outline-none focus:border-pink-500" value={specMapping[h].targetName} onChange={e => updateSpecTargetName(h, e.target.value)} placeholder="Target Name..." />)}</div>))}</div></div>
                      <div className="bg-[#121212] p-3 rounded-lg border border-white/10"><div className="flex justify-between items-center mb-2"><h3 className="text-xs font-bold text-green-400">GLOBAL SPECS</h3><button onClick={addGlobalSpec} className="text-[10px] text-gray-400 hover:text-white">+ Add</button></div>{globalSpecs.map((g, idx) => (<div key={idx} className="flex gap-1 mb-1"><input placeholder="Key" className="w-1/2 bg-[#1a1a1a] border border-white/10 rounded px-1 text-[10px] text-white" value={g.key} onChange={e => updateGlobalSpec(idx, 'key', e.target.value)} /><input placeholder="Value" className="w-1/2 bg-[#1a1a1a] border border-white/10 rounded px-1 text-[10px] text-white" value={g.value} onChange={e => updateGlobalSpec(idx, 'value', e.target.value)} /></div>))}</div>
                  </div>
                  <div className="flex-1 bg-[#121212] border border-white/10 rounded-lg overflow-hidden flex flex-col"><div className="p-2 bg-white/5 border-b border-white/10 flex justify-between items-center"><h3 className="text-xs font-bold text-white flex items-center gap-2"><Table size={12}/> DATA PREVIEW</h3><div className="flex gap-4"><div className="flex items-center gap-2 bg-black/40 px-2 py-1 rounded border border-white/5"><div className="w-2 h-2 bg-green-500 rounded-full shadow-[0_0_5px_#22c55e]"></div><span className="text-[10px] font-bold text-green-100 uppercase tracking-wide">Mapped</span></div><div className="flex items-center gap-2 bg-black/40 px-2 py-1 rounded border border-white/5"><div className="w-2 h-2 bg-red-500 rounded-full shadow-[0_0_5px_#ef4444]"></div><span className="text-[10px] font-bold text-red-100 uppercase tracking-wide">Invalid / Missing</span></div></div></div><div className="flex-1 overflow-auto"><table className="w-full text-left border-collapse relative"><thead className="sticky top-0 bg-[#1a1a1a] z-10 shadow-sm"><tr><th className="p-2 border-b border-white/10 w-8 text-center bg-[#1a1a1a]"><button onClick={toggleAllRows}><CheckSquare size={14} className="text-gray-400"/></button></th>{excelHeaders.map(h => { const mappedField = mappedColumns[h]; return (<th key={h} className={`p-2 border-b border-r border-white/10 text-[10px] font-bold uppercase whitespace-nowrap bg-[#1a1a1a] ${mappedField ? 'text-green-400 border-b-green-500/50' : 'text-gray-300'}`}><div className="flex flex-col"><span>{h}</span>{mappedField && <span className="text-[8px] bg-green-900/40 px-1 rounded text-green-300 w-fit mt-0.5">{mappedField.toUpperCase().replace('_', ' ')}</span>}</div></th>); })}</tr></thead><tbody className="text-[10px] text-gray-300 font-mono">{excelData.map((row, idx) => { return (<tr key={idx} className={`border-b border-white/5 hover:bg-white/5 ${selectedRowIndices[idx] ? 'bg-white/5' : 'opacity-50'}`}><td className="p-2 text-center border-r border-white/5"><button onClick={() => toggleRowSelection(idx)}>{selectedRowIndices[idx] ? <CheckSquare size={14} className="text-green-400"/> : <Square size={14} className="text-gray-600"/>}</button></td>{excelHeaders.map(h => { const mappedField = mappedColumns[h]; const isRequired = mappedField === 'name' || mappedField === 'tag_number'; const isMissing = isRequired && (!row[h] || row[h].toString().trim() === ''); return (<td key={h} className={`p-2 whitespace-nowrap border-r border-white/5 max-w-[150px] truncate ${mappedField ? 'bg-green-900/5' : ''} ${isMissing && selectedRowIndices[idx] ? 'bg-red-500/20 text-red-200 font-bold border-red-500/30' : ''}`}>{row[h]}</td>); })}</tr>); })}</tbody></table></div></div>
              </div>
          </div>
      )}

      {/* --- CREATE ASSET MODAL --- */}
      {isCreateOpen && (<div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[100] backdrop-blur-sm"><div className="bg-[#1a1a1a] p-8 rounded-2xl w-[800px] max-h-[90vh] overflow-auto border border-white/20 animate-in zoom-in-95 duration-200"><div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4"><h2 className="text-2xl font-bold text-white flex items-center gap-3"><Plus className="text-cyan-400"/> NEW ASSET</h2><button onClick={() => setCreateOpen(false)} className="text-gray-500 hover:text-white"><X size={24}/></button></div><form onSubmit={handleSubmitAsset} className="space-y-6"><div className="grid grid-cols-2 gap-4"><div><label className="text-xs text-gray-500 font-bold mb-1 block">Name / Description *</label><input className="w-full bg-[#1a1a1a] p-3 rounded-xl border border-white/10 text-white text-sm focus:border-cyan-500 outline-none" required value={newAsset.name} onChange={e=>setNewAsset({...newAsset, name: e.target.value})} /></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Tag No (Unique) *</label><input className="w-full bg-[#1a1a1a] p-3 rounded-xl border border-white/10 text-white text-sm focus:border-cyan-500 outline-none" required value={newAsset.tag_number} onChange={e=>setNewAsset({...newAsset, tag_number: e.target.value})} /></div></div><div className="grid grid-cols-3 gap-4"><div><label className="text-xs text-gray-500 font-bold mb-1 block">Serial No (Mfg)</label><input className="w-full bg-[#1a1a1a] p-3 rounded-xl border border-white/10 text-white text-sm focus:border-cyan-500 outline-none" value={newAsset.serial_number} onChange={e=>setNewAsset({...newAsset, serial_number: e.target.value})} /></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Make / Model</label><input className="w-full bg-[#1a1a1a] p-3 rounded-xl border border-white/10 text-white text-sm focus:border-cyan-500 outline-none" value={newAsset.model} onChange={e=>setNewAsset({...newAsset, model: e.target.value})} /></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Category *</label><select className="w-full bg-[#1a1a1a] p-3 rounded-xl border border-white/10 text-white text-sm focus:border-cyan-500 outline-none" value={newAsset.category} onChange={e=>setNewAsset({...newAsset, category: e.target.value})}><option className="bg-[#1a1a1a]" value="">Select Category</option>{categoryList.map(c => <option key={c} className="bg-[#1a1a1a]" value={c}>{c}</option>)}<option value="OTHER" className="bg-[#1a1a1a] text-yellow-400 font-bold">+ OTHER (NEW)</option></select>{newAsset.category === "OTHER" && <input className="w-full mt-2 bg-yellow-900/20 border border-yellow-500/50 p-2 rounded-lg text-yellow-200 text-sm" placeholder="Type New Category..." value={customCategory} onChange={e=>setCustomCategory(e.target.value)} autoFocus required />}</div></div><div className="grid grid-cols-3 gap-3"><div><label className="text-xs text-gray-500 font-bold mb-1 block">Section</label><input className="w-full bg-[#1a1a1a] p-3 rounded-xl border border-white/10 text-white text-sm focus:border-cyan-500 outline-none" value={newAsset.section} onChange={e=>setNewAsset({...newAsset, section: e.target.value})} /></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Sub-Section</label><input className="w-full bg-[#1a1a1a] p-3 rounded-xl border border-white/10 text-white text-sm focus:border-cyan-500 outline-none" value={newAsset.sub_section} onChange={e=>setNewAsset({...newAsset, sub_section: e.target.value})} /></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Location</label><input className="w-full bg-[#1a1a1a] p-3 rounded-xl border border-white/10 text-white text-sm focus:border-cyan-500 outline-none" value={newAsset.location} onChange={e=>setNewAsset({...newAsset, location: e.target.value})} /></div></div><div><label className="text-xs text-gray-500 font-bold mb-1 block">Department</label>{showDeptField ? (<><select className="w-full bg-[#1a1a1a] p-3 rounded-xl border border-white/10 text-white text-sm focus:border-cyan-500 outline-none" value={newAsset.department} onChange={e=>setNewAsset({...newAsset, department: e.target.value})}><option className="bg-[#1a1a1a]" value="">Select Department</option>{deptList.map(d => <option key={d} className="bg-[#1a1a1a]" value={d}>{d}</option>)}<option value="OTHER" className="bg-[#1a1a1a] text-yellow-400 font-bold">+ OTHER (NEW)</option></select>{newAsset.department === "OTHER" && <input className="w-full mt-2 bg-yellow-900/20 border border-yellow-500/50 p-2 rounded-lg text-yellow-200 text-sm" placeholder="Type New Dept..." value={customDept} onChange={e=>setCustomDept(e.target.value)} autoFocus required />}</>) : (<div className="w-full bg-white/5 p-3 rounded-xl border border-white/10 text-gray-400 text-sm flex items-center gap-2"><Briefcase size={14} /> Locked: <span className="text-white font-bold">{user.department}</span></div>)}</div><div className="border-t border-white/10 pt-4 mt-2"><label className="text-xs text-purple-400 uppercase font-bold mb-2 block">Technical Specs (Optional)</label>{manualSpecs.map((spec, idx) => (<div key={idx} className="flex gap-2 mb-2"><input placeholder="Key (e.g. Power)" className="w-1/3 bg-[#1a1a1a] p-2 rounded-lg border border-white/10 text-white text-xs focus:border-purple-500 outline-none" value={spec.key} onChange={e => updateSpecRow(idx, 'key', e.target.value)} /><input placeholder="Value (e.g. 75kW)" className="w-2/3 bg-[#1a1a1a] p-2 rounded-lg border border-white/10 text-white text-xs focus:border-purple-500 outline-none" value={spec.value} onChange={e => updateSpecRow(idx, 'value', e.target.value)} /></div>))}<button type="button" onClick={addSpecRow} className="text-xs text-gray-400 hover:text-white">+ Add Another Spec</button></div><div className="flex gap-3 pt-4 border-t border-white/10"><button type="button" onClick={() => setCreateOpen(false)} className="flex-1 bg-gray-700 py-3 rounded-xl text-white text-sm font-bold hover:bg-gray-600">CANCEL</button><button className="flex-1 bg-gradient-to-r from-cyan-600 to-blue-600 py-3 rounded-xl text-white font-bold text-sm hover:from-cyan-500 hover:to-blue-500 shadow-lg">{assetModalMode === 'EDIT' ? "SAVE CHANGES" : "CREATE ASSET"}</button></div></form></div></div>)}

      {/* --- PERMIT MODAL --- */}
      {isPermitModalOpen && (
        <div className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto">
            <div className="bg-[#121212] w-full max-w-5xl rounded-xl border border-orange-500/30 shadow-2xl my-auto animate-in zoom-in-95">
                <div className="bg-gradient-to-r from-[#1a1a1a] to-[#0f0f0f] p-6 border-b border-orange-500/30 flex justify-between items-start rounded-t-xl">
                    <div><div className="flex items-center gap-3 text-orange-500 mb-1"><Shield size={24} className="fill-current"/><h2 className="text-2xl font-bold tracking-tight">PERMIT TO WORK (PTW)</h2></div><div className="text-xs text-gray-400 font-mono tracking-wider">ASSET: <span className="text-white">{selectedAsset?.tag_number}</span> | <span className="text-white">{selectedAsset?.name}</span></div></div>
                    <button onClick={() => setPermitModalOpen(false)} className="text-gray-500 hover:text-white"><X size={24}/></button>
                </div>
                <form onSubmit={handleIssuePermit} className="p-8 space-y-8">
                    <div className="grid grid-cols-2 gap-4 bg-white/5 p-4 rounded-xl border border-white/10">
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Issuer Name (You)</label>
                            <div className="bg-black/30 p-3 rounded-lg border border-white/10 text-white font-bold flex items-center gap-2">
                                <User size={14} className="text-gray-400"/> {user.full_name || user.username}
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Issuer Department</label>
                            <div className="bg-black/30 p-3 rounded-lg border border-white/10 text-white font-bold flex items-center gap-2">
                                <Briefcase size={14} className="text-gray-400"/> {user.department || "General"}
                            </div>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="space-y-4">
                            <div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Receiver Department *</label>
                            <select className="w-full bg-[#0a0a0a] border border-orange-500/50 rounded-lg p-3 text-white text-sm font-bold focus:border-orange-400 outline-none" required value={permitForm.receiver_department} onChange={e => setPermitForm({...permitForm, receiver_department: e.target.value})}>
                                <option value="" className="text-gray-500">Select Department...</option>
                                {/* Dynamic Dept List */}
                                {deptList.filter(d => d !== user.department).map(d => <option key={d} value={d}>{d}</option>)}
                            </select></div>
                            <div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Description of Work</label><textarea className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-4 text-white text-sm focus:border-orange-500 outline-none h-32 resize-none" placeholder="What work needs to be done?" required value={permitForm.description} onChange={e => setPermitForm({...permitForm, description: e.target.value})}></textarea></div>
                            <div className="grid grid-cols-2 gap-4"><div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Receiver (Technician)</label><input className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white text-sm focus:border-orange-500 outline-none" required value={permitForm.receiver_name} onChange={e => setPermitForm({...permitForm, receiver_name: e.target.value})}/></div><div><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Priority</label><select className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg p-3 text-white text-sm focus:border-orange-500 outline-none" value={permitForm.priority} onChange={e => setPermitForm({...permitForm, priority: e.target.value})}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></div></div>
                        </div>
                        <div className="bg-[#1a1a1a] p-6 rounded-xl border border-white/5 space-y-4">
                            <h3 className="text-orange-400 font-bold text-sm flex items-center gap-2"><Clock size={16}/> PERMIT VALIDITY</h3>
                            <div><label className="text-xs text-gray-500 mb-1 block">VALID FROM</label><input type="datetime-local" className="w-full bg-[#0a0a0a] border border-white/10 rounded p-2 text-white text-sm focus:border-orange-500 cursor-pointer" required value={permitForm.valid_from} onChange={e => setPermitForm({...permitForm, valid_from: e.target.value})} onClick={(e) => e.target.showPicker && e.target.showPicker()}/></div>
                            <div><label className="text-xs text-gray-500 mb-1 block">VALID TO</label><input type="datetime-local" className="w-full bg-[#0a0a0a] border border-white/10 rounded p-2 text-white text-sm focus:border-orange-500 cursor-pointer" required value={permitForm.valid_to} onChange={e => setPermitForm({...permitForm, valid_to: e.target.value})} onClick={(e) => e.target.showPicker && e.target.showPicker()}/></div>
                        </div>
                    </div>
                    <div><h3 className="text-sm font-bold text-cyan-400 mb-3 flex items-center gap-2"><CheckSquare size={16}/> NATURE OF WORK</h3><div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[{label: "Hot Work", icon: Flame}, {label: "Height Work", icon: ArrowRight}, {label: "Confined Space", icon: Box}, {label: "Electrical Work", icon: Zap}, {label: "Excavation", icon: AlertOctagon}, {label: "Lifting", icon: ArrowRight}, {label: "Chemical Handling", icon: FlaskConical}, {label: "Mechanical Work", icon: Settings}].map(item => (<CheckOption key={item.label} field="nature_of_work" label={item.label} colorClass="cyan" icon={item.icon || null} />))}</div></div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8"><div className="bg-red-900/5 border border-red-500/20 p-6 rounded-xl"><h3 className="text-red-400 font-bold text-sm mb-4 flex items-center gap-2"><AlertTriangle size={16}/> IDENTIFIED HAZARDS</h3><div className="grid grid-cols-2 gap-2">{["Flammable Gas", "Toxic Fumes", "High Pressure", "Live Voltage", "Moving Parts", "Heavy Lift", "Heat Stress", "Fall Hazard"].map(item => (<CheckOption key={item} field="hazards" label={item} colorClass="red" />))}</div></div><div className="bg-green-900/5 border border-green-500/20 p-6 rounded-xl"><h3 className="text-green-400 font-bold text-sm mb-4 flex items-center gap-2"><Lock size={16}/> CONTROLS & ISOLATION</h3><div className="grid grid-cols-2 gap-2">{["Isolation", "LOTO Applied", "Area Barricaded", "Fire Extinguisher", "Standby Person", "Gas Test", "Ventilation", "Permit Displayed"].map(item => (<CheckOption key={item} field="controls" label={item} colorClass="green" />))}</div></div></div>
                    <div className="bg-blue-900/5 border border-blue-500/20 p-6 rounded-xl"><h3 className="text-blue-400 font-bold text-sm mb-4 flex items-center gap-2"><HardHat size={16}/> PERSONAL PROTECTIVE EQUIPMENT (PPE)</h3><div className="flex flex-wrap gap-2 mb-3">{["Helmet", "Safety Shoes", "Gloves", "Goggles", "Safety Harness", "Ear Protection", "Face Shield", "Respirator"].map(item => (<div key={item} onClick={() => handleTogglePermitArray('ppe', item)} className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold border transition-all ${permitForm.ppe.includes(item) ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-900/50' : 'bg-[#0a0a0a] text-gray-400 border-white/10 hover:border-white/30'}`}>{item}</div>))}</div><div className="flex items-center gap-2 mt-2"><div onClick={() => setShowOtherPPE(!showOtherPPE)} className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold border transition-all ${showOtherPPE ? 'bg-blue-600 text-white border-blue-500' : 'bg-[#0a0a0a] text-gray-400 border-white/10 hover:border-white/30'}`}>OTHER</div>{showOtherPPE && (<input className="bg-[#0a0a0a] border border-blue-500/50 text-white text-xs p-2 rounded-lg outline-none w-48 animate-in fade-in" placeholder="Specify Other PPE..." value={otherPPE} onChange={e => setOtherPPE(e.target.value)} autoFocus />)}</div></div>
                    <div className="flex justify-end gap-4 pt-6 border-t border-white/10"><button type="button" onClick={() => setPermitModalOpen(false)} className="px-6 py-3 rounded-lg font-bold text-gray-400 hover:text-white hover:bg-white/5 transition-all">CANCEL</button><button className="px-8 py-3 rounded-lg font-bold text-white bg-gradient-to-r from-orange-600 to-red-600 shadow-lg hover:opacity-90 flex items-center gap-2"><FileText size={18}/> REQUEST PERMIT</button></div>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};

export default Assets;