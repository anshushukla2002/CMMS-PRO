import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

const PrintPermit = () => {
  const { id } = useParams();
  const [permit, setPermit] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPermit = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Unauthorized: No login token found.");

        const res = await axios.get(`/api/permits/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setPermit(res.data);
      } catch (err) {
        console.error("Fetch Error:", err);
        setError(err.response?.data?.error || err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchPermit();
  }, [id]);

  if (loading) return <div className="p-10 text-center font-bold text-gray-500">Loading Permit...</div>;
  if (error) return <div className="p-10 text-center text-red-600 font-bold border-2 border-red-500">ERROR: {error}</div>;
  if (!permit) return <div className="p-10 text-center text-gray-500">Permit Not Found.</div>;

  const parseList = (json) => {
      try { return JSON.parse(json || "[]"); } catch { return []; }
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

        {/* DETAILS */}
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
                    <div className="flex justify-between border-b border-gray-300 pb-1"><span>Valid From:</span> <span>{new Date(permit.valid_from).toLocaleString()}</span></div>
                    <div className="flex justify-between border-b border-gray-300 pb-1"><span>Valid To:</span> <span>{new Date(permit.valid_to).toLocaleString()}</span></div>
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
                <ul className="list-disc pl-4 space-y-1">
                    {parseList(permit.hazards).map(h => <li key={h}>{h}</li>)}
                </ul>
            </div>
            <div>
                <h4 className="font-bold border-b border-black mb-2 text-green-600">CONTROLS</h4>
                <ul className="list-disc pl-4 space-y-1">
                    {parseList(permit.controls).map(c => <li key={c}>{c}</li>)}
                </ul>
            </div>
            <div>
                <h4 className="font-bold border-b border-black mb-2 text-blue-600">PPE</h4>
                <ul className="list-disc pl-4 space-y-1">
                    {parseList(permit.ppe).map(p => <li key={p}>{p}</li>)}
                </ul>
            </div>
        </div>

        {/* SIGNATURES */}
        <div className="mt-16 grid grid-cols-3 gap-10 text-center">
            <div><div className="border-b-2 border-black mb-2 h-10"></div><span className="font-bold text-xs uppercase">Issuing Authority</span></div>
            <div><div className="border-b-2 border-black mb-2 h-10"></div><span className="font-bold text-xs uppercase">Job Receiver</span></div>
            <div><div className="border-b-2 border-black mb-2 h-10"></div><span className="font-bold text-xs uppercase">HSE Officer</span></div>
        </div>
        
        {/* AUTO PRINT SCRIPT */}
        <button onClick={() => window.print()} className="fixed top-4 right-4 bg-blue-600 text-white px-4 py-2 rounded shadow-lg print:hidden">PRINT PAGE</button>
    </div>
  );
};

export default PrintPermit;