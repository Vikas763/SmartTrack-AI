import { useState, useEffect } from "react";
import axios from "axios";

function Dashboard({ token, onLogout }) {
  const [tickets, setTickets] = useState([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [solutions, setSolutions] = useState({});

  // High-tech background image (Abstract Dark Circuit/Network)
  const bgImage = "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=2070&auto=format&fit=crop";

  const fetchTickets = async () => {
    try {
      const response = await axios.get("https://smarttrack-ai-ycph.onrender.com/tickets", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTickets(response.data.reverse());
    } catch (error) {
      console.error("Error fetching tickets:", error);
    }
  };

  // 1. Fixed Delete Function (Added Headers)
  const deleteTicket = async (id) => {
    if (!window.confirm("Delete this ticket permanently?")) return;
    try {
      await axios.delete(`https://smarttrack-ai-ycph.onrender.com/tickets/${id}`, {
        headers: { Authorization: `Bearer ${token}` } // <--- ADDED THIS
      });
      fetchTickets();
    } catch (error) {
      console.error("Failed to delete:", error);
    }
  };

  // 2. Fixed Resolve Function (Added Headers)
  const resolveTicket = async (id) => {
    try {
      await axios.patch(
        `https://smarttrack-ai-ycph.onrender.com/tickets/${id}/resolve`,
        {}, // Empty body
        { headers: { Authorization: `Bearer ${token}` } } // <--- ADDED THIS
      );
      fetchTickets(); 
    } catch (error) {
      console.error("Failed to resolve ticket:", error);
    }
  };

  const requestFix = async (id) => {
    setSolutions(prev => ({ ...prev, [id]: "AI is writing code..." }));
    try {
      // FIX: Added the headers object with the Authorization token
      const response = await axios.post(
        `https://smarttrack-ai-ycph.onrender.com/tickets/${id}/solve`, 
        {}, // Empty body
        { headers: { Authorization: `Bearer ${token}` } } // <--- THIS WAS MISSING
      );
      setSolutions(prev => ({ ...prev, [id]: response.data.solution }));
    } catch (error) {
      console.error(error);
      setSolutions(prev => ({ ...prev, [id]: "AI could not solve this." }));
    }
  };

  useEffect(() => {
    fetchTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createTicket = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(
        "https://smarttrack-ai-ycph.onrender.com/tickets",
        { title: title, description: desc },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTitle("");
      setDesc("");
      fetchTickets();
    } catch (error) {
      console.error("Failed to create ticket:", error);
    }
    setLoading(false);
  };

  const activeTickets = tickets.filter(t => t.status !== 'Resolved');
  const resolvedTickets = tickets.filter(t => t.status === 'Resolved');

  // Reusable Card Component
  const TicketCard = ({ ticket, isResolved }) => (
    <div className={`backdrop-blur-xl bg-black/60 p-6 rounded-2xl border transition-all duration-300 relative group shadow-2xl ${isResolved ? 'border-green-500/30 opacity-60 grayscale-[50%]' : 'border-white/10 hover:border-cyan-400/50 hover:shadow-cyan-500/20 hover:-translate-y-1'}`}>
      
      <button 
        onClick={() => deleteTicket(ticket.id)} 
        className="absolute top-4 right-4 text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
        title="Delete Permanently"
      >✕</button>

      {!isResolved && (
        <button 
          onClick={() => resolveTicket(ticket.id)} 
          className="absolute top-4 right-10 text-gray-500 hover:text-green-400 opacity-0 group-hover:opacity-100 transition-opacity text-xl font-bold"
          title="Mark as Resolved"
        >✓</button>
      )}

      <div className="flex flex-wrap justify-between items-start gap-2 mb-3 pr-16">
        <h3 className={`font-bold text-xl ${isResolved ? 'line-through text-gray-500' : 'text-white'}`}>
          {ticket.title}
        </h3>
        
        <div className="flex gap-2">
          <span className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase border shadow-lg ${
            ticket.priority === 'High' || ticket.priority === 'Critical' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 
            ticket.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' : 
            'bg-green-500/20 text-green-400 border-green-500/30'
          }`}>
            {ticket.priority}
          </span>
          {ticket.category && (
            <span className="px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase bg-blue-500/20 text-blue-300 border border-blue-500/30 shadow-lg">
              {ticket.category}
            </span>
          )}
        </div>
      </div>
      
      <p className="text-gray-400 text-sm mb-5 leading-relaxed font-light">{ticket.description}</p>
      
      {!isResolved && (
        solutions[ticket.id] ? (
          <div className="bg-black/80 p-4 rounded-xl mt-4 border border-cyan-500/30 shadow-[inset_0_0_20px_rgba(0,255,255,0.1)]">
            <h4 className="text-cyan-400 text-xs font-bold uppercase mb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span> AI Suggested Fix
            </h4>
            <pre className="text-xs text-gray-300 whitespace-pre-wrap font-mono overflow-x-auto custom-scrollbar">{solutions[ticket.id]}</pre>
          </div>
        ) : (
          <button 
            onClick={() => requestFix(ticket.id)}
            className="text-xs flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition font-medium border border-cyan-500/20 hover:border-cyan-400 px-4 py-2 rounded-lg hover:bg-cyan-500/10 group-hover:shadow-[0_0_10px_rgba(34,211,238,0.2)]"
          >
            <span>✨</span> Ask AI to Fix This
          </button>
        )
      )}
    </div>
  );

  return (
    <div 
      className="min-h-screen relative font-sans text-white overflow-y-auto bg-cover bg-fixed bg-center"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      {/* Heavy dark overlay to make text readable against the busy background */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900/95 via-black/90 to-gray-900/95 z-0 fixed"></div>

      <div className="relative z-10 p-6 md:p-12">
        {/* Navbar */}
        <div className="flex justify-between items-end mb-12 max-w-7xl mx-auto border-b border-white/10 pb-6">
          <div>
            <h1 className="text-5xl font-black tracking-tighter text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">
              Smart<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">Track</span>
            </h1>
            <p className="text-gray-400 text-sm mt-2 tracking-[0.2em] uppercase font-medium">Intelligent Bug Triage System</p>
          </div>
          <button onClick={onLogout} className="text-xs font-bold text-gray-500 hover:text-white transition uppercase tracking-widest border border-white/10 px-4 py-2 rounded-full hover:bg-white/5 hover:border-white/30">
            Logout
          </button>
        </div>

        <div className="max-w-7xl mx-auto grid gap-12 lg:grid-cols-[400px_1fr]">
          
          {/* New Ticket Form - Sticky Sidebar */}
          <div className="h-fit lg:sticky lg:top-10">
            <div className="backdrop-blur-2xl bg-black/40 p-8 rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-purple-600"></div>
              <h2 className="text-2xl font-bold mb-6 text-white flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-cyan-500/20 text-cyan-400 text-lg">+</span> 
                New Ticket
              </h2>
              <form onSubmit={createTicket} className="flex flex-col gap-5">
                <input 
                  className="p-4 rounded-xl bg-black/50 border border-white/10 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 focus:outline-none transition text-white placeholder-gray-600 font-medium"
                  placeholder="Bug Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
                <textarea 
                  className="p-4 rounded-xl bg-black/50 border border-white/10 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 focus:outline-none transition h-40 text-white placeholder-gray-600 resize-none leading-relaxed font-light"
                  placeholder="Describe the issue in detail..." value={desc} onChange={(e) => setDesc(e.target.value)} required />
                <button disabled={loading} className="py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 rounded-xl font-bold transition shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] disabled:opacity-50 text-white tracking-wide uppercase text-sm">
                  {loading ? "Analyzing..." : "Submit & Analyze"}
                </button>
              </form>
            </div>
          </div>

          {/* Ticket Lists Column */}
          <div className="grid gap-16 content-start">
            
            {/* Active Tickets */}
            <div className="relative">
               {/* Vertical Line Connector */}
              <div className="absolute left-[-20px] top-4 bottom-0 w-[2px] bg-gradient-to-b from-cyan-500/50 to-transparent hidden lg:block"></div>
              
              <h2 className="text-2xl font-bold mb-8 text-white flex items-center gap-4">
                <span className="w-3 h-3 bg-cyan-500 rounded-full shadow-[0_0_10px_#06b6d4]"></span>
                Active Issues 
                <span className="text-xs bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 px-3 py-1 rounded-full">{activeTickets.length}</span>
              </h2>
              <div className="grid gap-6">
                {activeTickets.map((ticket) => (
                  <TicketCard key={ticket.id} ticket={ticket} isResolved={false} />
                ))}
                {activeTickets.length === 0 && (
                  <div className="text-center py-16 border border-dashed border-white/10 rounded-3xl bg-white/5 backdrop-blur-sm">
                    <p className="text-gray-500 text-lg">No active bugs. All systems nominal. 🟢</p>
                  </div>
                )}
              </div>
            </div>

            {/* Resolved Tickets - ALWAYS VISIBLE NOW */}
            <div className="relative">
               {/* Vertical Line Connector */}
               <div className="absolute left-[-20px] top-4 bottom-0 w-[2px] bg-gradient-to-b from-green-500/50 to-transparent hidden lg:block"></div>

              <h2 className="text-2xl font-bold mb-8 text-gray-300 flex items-center gap-4">
                <span className="w-3 h-3 bg-green-500 rounded-full shadow-[0_0_10px_#22c55e]"></span>
                Resolved Archive
                <span className="text-xs bg-green-500/10 text-green-300 border border-green-500/20 px-3 py-1 rounded-full">{resolvedTickets.length}</span>
              </h2>
              
              <div className="grid gap-6">
                {resolvedTickets.length > 0 ? (
                  resolvedTickets.map((ticket) => (
                    <TicketCard key={ticket.id} ticket={ticket} isResolved={true} />
                  ))
                ) : (
                   <div className="py-10 text-left pl-2 opacity-50">
                    <p className="text-gray-600 italic border-l-2 border-gray-700 pl-4">Resolved tickets will appear here...</p>
                   </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;