import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import Dashboard from "./Dashboard";
import Particles, { initParticlesEngine } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";

// --- REUSABLE INPUT COMPONENT WITH EYE TOGGLE ---
// --- REUSABLE INPUT COMPONENT WITH EYE TOGGLE ---
const InputWithIcon = ({ type = "text", placeholder, value, onChange, isSecure }) => {
  const [show, setShow] = useState(false);
  
  // LOGIC FIX: 
  // If isSecure is true -> toggle between "text" (visible) and "password" (dots).
  // If isSecure is false -> use the passed "type" (e.g., "text", "email").
  const inputType = isSecure ? (show ? "text" : "password") : type;

  return (
    <div className="relative w-full">
      <input
        className="w-full p-3 pr-12 rounded-xl bg-white/5 border border-white/10 focus:border-blue-500 focus:outline-none transition text-white placeholder-gray-400"
        type={inputType}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required
      />
      {isSecure && (
        <button
          type="button" // Prevent form submission
          onClick={() => setShow(!show)}
          className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition focus:outline-none cursor-pointer z-20"
        >
          {show ? (
            // Eye Open Icon
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
          ) : (
            // Eye Closed Icon
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
};

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [company, setCompany] = useState("");
  const [accessCode, setAccessCode] = useState(""); 
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState("");
  const [init, setInit] = useState(false);

  useEffect(() => {
    initParticlesEngine(async (engine) => { await loadSlim(engine); }).then(() => { setInit(true); });
  }, []);

  const particlesOptions = useMemo(() => ({
      background: { color: { value: "#0a0a0a" } },
      fpsLimit: 120,
      interactivity: { events: { onHover: { enable: true, mode: "grab" } }, modes: { grab: { distance: 140, links: { opacity: 0.5 } } } },
      particles: { color: { value: "#ffffff" }, links: { color: "#3b82f6", distance: 150, enable: true, opacity: 0.2, width: 1 }, move: { enable: true, speed: 1 }, number: { density: { enable: true, area: 800 }, value: 80 }, opacity: { value: 0.3 }, shape: { type: "circle" }, size: { value: { min: 1, max: 3 } } },
      detectRetina: true,
    }), []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError("");
    
    // Use the Docker/Render URL if deployed, otherwise localhost
    // IMPORTANT: If you are running Docker locally, keep this as localhost for now
    // If you are deploying, change this to your Render URL
    const BASE_URL = "https://smarttrack-ai-ycph.onrender.com"; 

    const endpoint = isLogin ? "/token" : "/users";
    const payload = isLogin 
      ? new URLSearchParams({ username, password }) 
      : { username, password, company, access_code: accessCode };

    try {
      const response = await axios.post(`${BASE_URL}${endpoint}`, payload);
      
      if (isLogin) {
        const accessToken = response.data.access_token;
        setToken(accessToken);
        localStorage.setItem("token", accessToken);
      } else {
        alert(isLogin ? "Welcome back!" : "Team Created/Joined! Please log in.");
        setIsLogin(true);
      }
    } catch (err) {
      console.error(err);
      if (err.response && err.response.status === 403) {
        setError("Wrong Access Code for this Company!");
      } else {
        setError("Authentication failed. Check details.");
      }
    }
  };

  const logout = () => {
    setToken(null);
    localStorage.removeItem("token");
  };

  if (token) return <Dashboard token={token} onLogout={logout} />;

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {init && <Particles id="tsparticles" options={particlesOptions} className="absolute inset-0 -z-10" />}
      <div className="flex items-center justify-center gap-10 z-10 relative">
        <h1 className="text-7xl font-black text-white/20 uppercase tracking-widest select-none hidden md:block">Smart</h1>
        
        <div className="p-8 rounded-3xl w-96 border border-white/10 shadow-2xl backdrop-blur-md bg-black/40">
          <h1 className="text-3xl font-bold mb-6 text-center bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
            {isLogin ? "Welcome Back" : "Join Your Team"}
          </h1>
          
          {error && <p className="text-red-400 text-sm text-center mb-4 bg-red-500/10 py-2 rounded border border-red-500/20">{error}</p>}

          <form onSubmit={handleAuth} className="flex flex-col gap-4">
            
            {/* Username Field - Always Visible */}
            <InputWithIcon 
              type="text" 
              placeholder="Username" 
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
            />
            
            {!isLogin && (
              <>
                <InputWithIcon 
                  type="text" 
                  placeholder="Company Name" 
                  value={company} 
                  onChange={(e) => setCompany(e.target.value)} 
                />
                
                {/* Access Code - SECURE FIELD */}
                <InputWithIcon 
                  isSecure={true}
                  placeholder="Create/Enter Team Access Code" 
                  value={accessCode} 
                  onChange={(e) => setAccessCode(e.target.value)} 
                />
              </>
            )}

            {/* Password Field - SECURE FIELD */}
            <InputWithIcon 
              isSecure={true}
              placeholder="Password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
            />
            
            <button className="py-3 mt-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl font-bold hover:opacity-90 hover:shadow-lg hover:shadow-blue-500/30 transition transform active:scale-95 text-white relative overflow-hidden group">
              <span className="relative z-10">{isLogin ? "Login" : "Sign Up"}</span>
              <div className="absolute inset-0 h-full w-full bg-gradient-to-r from-purple-600 to-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-400">
            {isLogin ? "Don't have an account?" : "Already have an account?"}
            <button onClick={() => setIsLogin(!isLogin)} className="ml-2 text-blue-400 hover:text-blue-300 font-semibold hover:underline transition">{isLogin ? "Sign Up" : "Login"}</button>
          </p>
        </div>

        <h1 className="text-7xl font-black text-white/20 uppercase tracking-widest select-none hidden md:block">Track</h1>
      </div>
    </div>
  );
}

export default App;