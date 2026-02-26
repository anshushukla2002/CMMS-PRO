import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

const PrintPermit = () => {
  const { id } = useParams();
  const [permit, setPermit] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPermit = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Unauthorized: No login token found.");

        const res = await axios.get(`/api/permits/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setPermit(res.data);
        
        setTimeout(() => window.print(), 800);
      } catch (err) {
        setError(err.response?.data?.error || err.message);
      }
    };
    fetchPermit();
  }, [id]);

  if (error) return <div className="p-10 text-red-600 font-bold text-center">ACCESS DENIED: {error}</div>;
  if (!permit) return <div className="p-10 text-center text-gray-500">Loading Secure Document...</div>;

  const parseList = (json) => {
      try { return JSON.parse(json || "[]"); } catch { return []; }
  };

  // Helper for consistent date formatting
  const formatDateTime = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleString();
  };

  return (
    <div className="bg-white text-black p-10 max-w-[210mm] mx-auto min-h-screen font-sans">
        {/* HEADER */}
        <div className="border-b-4 border-black pb-4 mb-8 flex justify-between items-end">
            <div>
                <h1 className="text-4xl font-black tracking-tighter">CMMS PRO</h1>
                <p className="text-sm font-bold text-gray-600">INDUSTRIAL SAFETY CLEARANCE</p>
            </div>
            <div className="text-right">
                <div className="text-3xl font-bold">{permit.tag_number || "N/A"}</div>
                <div className="text-sm uppercase tracking-widest">PERMIT #{permit.id}</div>
            </div>
        </div>

        {/* SECTION 1 & 2: Details and Validity */}
        <div className="grid grid-cols-2 gap-8 mb-8">
            <div className="border border-black p-4">
                <h3 className="font-bold bg-black text-white px-2 py-1 mb-3 text-sm uppercase">Permit Details</h3>
                <div className="space-y-2 text-sm">
                    <div className="flex justify-between border-b border-gray-300 pb-1"><span>Status:</span> <strong>{permit.status}</strong></div>
                    <div className="flex justify-between border-b border-gray-300 pb-1"><span>Priority:</span> <strong>{permit.priority}</strong></div>
                    <div className="flex justify-between border-b border-gray-300 pb-1"><span>Issuer:</span> <span>{permit.issued_by}</span></div>
                    <div className="flex justify-between border-b border-gray-300 pb-1"><span>Receiver:</span> <span>{permit.receiver_name}</span></div>
                </div>
            </div>
            <div className="border border-black p-4">
                <h3 className="font-bold bg-black text-white px-2 py-1 mb-3 text-sm uppercase">Validity & Location</h3>
                <div className="space-y-2 text-sm">
                    <div className="flex justify-between border-b border-gray-300 pb-1"><span>Asset Name:</span> <strong>{permit.asset_name}</strong></div>
                    <div className="flex justify-between border-b border-gray-300 pb-1"><span>Valid From:</span> <span>{formatDateTime(permit.valid_from)}</span></div>
                    <div className="flex justify-between border-b border-gray-300 pb-1"><span>Valid To:</span> <span>{formatDateTime(permit.valid_to)}</span></div>
                </div>
            </div>
        </div>

        {/* DESCRIPTION */}
        <div className="mb-8">
            <h3 className="font-bold border-b-2 border-black mb-2 uppercase text-sm">Description of Work</h3>
            <p className="p-4 border border-gray-300 bg-gray-50 text-sm leading-relaxed">{permit.description}</p>
        </div>

        {/* SAFETY MATRIX */}
        <div className="grid grid-cols-3 gap-4 mb-8 text-sm">
            <div>
                <h4 className="font-bold border-b border-black mb-2 text-red-600">HAZARDS</h4>
                <ul className="list-disc pl-4 space-y-1">{parseList(permit.hazards).map(h => <li key={h}>{h}</li>)}</ul>
            </div>
            <div>
                <h4 className="font-bold border-b border-black mb-2 text-green-600">CONTROLS</h4>
                <ul className="list-disc pl-4 space-y-1">{parseList(permit.controls).map(c => <li key={c}>{c}</li>)}</ul>
            </div>
            <div>
                <h4 className="font-bold border-b border-black mb-2 text-blue-600">PPE</h4>
                <ul className="list-disc pl-4 space-y-1">{parseList(permit.ppe).map(p => <li key={p}>{p}</li>)}</ul>
            </div>
        </div>

        {/* SIGNATURES */}
        <div className="mt-16 grid grid-cols-3 gap-10 text-center">
            <div>
                <div className="border-b-2 border-black mb-2 h-10 flex items-end justify-center font-mono text-[10px]">
                    {formatDateTime(permit.created_at)}
                </div>
                <span className="font-bold text-xs uppercase">Issuing Authority</span>
            </div>
            <div>
                <div className="border-b-2 border-black mb-2 h-10 flex items-end justify-center font-mono text-[10px]">
                    {/* Receiver date is the Start of work (valid_from) */}
                    {permit.status !== 'OPEN' && permit.status !== 'REJECTED' ? formatDateTime(permit.valid_from) : ""}
                </div>
                <span className="font-bold text-xs uppercase">Job Receiver</span>
            </div>
            <div>
                <div className="border-b-2 border-black mb-2 h-10 flex flex-col justify-end items-center font-mono text-[10px]">
                    <span className="font-bold text-[9px]">{permit.safety_approved_at ? "APPROVED" : ""}</span>
                    <span>{formatDateTime(permit.safety_approved_at)}</span>
                </div>
                <span className="font-bold text-xs uppercase">HSE Officer</span>
            </div>
        </div>

        {/* SECTION 9: JOB COMPLETION & CLOSURE */}
        <div className="mt-12 border border-black text-[10px]">
            <div className="bg-gray-200 font-bold p-1 border-b border-black text-sm uppercase">9. Job Completion & Closure</div>
            
            {/* WORK COMPLETED AT ROW */}
            <div className="border-b border-black p-2 flex items-center justify-center bg-gray-50 h-10">
                <span className="font-bold mr-2 text-xs">WORK COMPLETED AT:</span>
                <span className="font-mono text-xs border-b border-black min-w-[220px] text-center font-bold">
                    {permit.work_completed_at ? formatDateTime(permit.work_completed_at) : "_______________________"}
                </span>
            </div>

            <div className="grid grid-cols-3 text-center h-16">
                <div className="p-2 border-r border-black pt-10">Returned By (Receiver)</div>
                <div className="p-2 border-r border-black pt-10">Verified By (Issuer)</div>
                <div className="p-2 pt-10">HSE Dept Closure</div>
            </div>
        </div>
        
        <div className="text-center mt-10 text-xs text-gray-400">Generated by CMMS Pro System | {new Date().toLocaleString()}</div>
    </div>
  );
};

export default PrintPermit;