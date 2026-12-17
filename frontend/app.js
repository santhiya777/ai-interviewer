
const { useState, useEffect, useRef } = React;
function fmt(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
// ==========================================
// 1. SUPABASE AND API CONFIGURATION
// ==========================================

const sb = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

const API = location.hostname === "localhost"
    ? "http://localhost:8000"
    : "https://ai-interviewer-ab7r.onrender.com";

const LV = {
    1: "Beginner",
    2: "Intermediate",
    3: "Advanced"
};

const LVD = {
    1: "Basics and simple concepts",
    2: "Everyday engineering skills",
    3: "Internals, concurrency, trade-offs"
};

const TOPICS = [
    "basics",
    "data-structures",
    "oop",
    "functions",
    "internals",
    "async",
    "testing",
    "web",
    "error-handling",
    "best-practices",
    "advanced"
];

let TOKEN = null;


// ==========================================
// 2. API HELPER
// ==========================================


async function api(path, body, ms = 60000) {
    const ctl = new AbortController();
    const tm = setTimeout(() => ctl.abort(), ms);

    try {
        const headers = {
            "Content-Type": "application/json"
        };

        // Send authorization only when a token exists
        if (TOKEN) {
            headers.Authorization = "Bearer " + TOKEN;
        }

        const r = await fetch(API + path, {
            method: body === undefined ? "GET" : "POST",
            headers,
            body: body === undefined
                ? undefined
                : JSON.stringify(body),
            signal: ctl.signal
        });

        const data = await r.json().catch(() => ({}));

        if (!r.ok) {
            console.error("API error:", r.status, data);
            throw new Error(
                data.detail || `Request failed: ${r.status}`
            );
        }

        return data;

    } catch (e) {
        if (e.name === "AbortError") {
            throw new Error("The AI is taking too long (busy).");
        }

        throw e;

    } finally {
        clearTimeout(tm);
    }
}

// ==========================================
// 3. AVATAR COMPONENT
// ==========================================

function Avatar({ speaking }) {
    return (
        <svg
            className="av"
            viewBox="0 0 240 180"
            role="img"
            aria-label="AI interviewer Alex"
        >
            <defs>
                <linearGradient
                    id="bg"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="1"
                >
                    <stop offset="0" stopColor="#2d4d45" />
                    <stop offset="1" stopColor="#1b2b38" />
                </linearGradient>
            </defs>

            <rect width="240" height="180" fill="url(#bg)" />

            <path
                d="M36 180c4-36 38-50 84-50s80 14 84 50z"
                fill="#35536e"
            />

            <path
                d="M104 131l16 24 16-24z"
                fill="#f4f4f0"
            />

            <rect
                x="107"
                y="104"
                width="26"
                height="30"
                rx="10"
                fill="#e0ad8c"
            />

            <g className="head">
                <ellipse cx="84" cy="82" rx="5" ry="9" fill="#e0ad8c" />
                <ellipse cx="156" cy="82" rx="5" ry="9" fill="#e0ad8c" />

                <ellipse
                    cx="120"
                    cy="78"
                    rx="35"
                    ry="41"
                    fill="#f0c4a2"
                />

                <path
                    d="M85 72c-3-33 19-47 36-46 23 1 40 15 34 46-5-15-14-24-35-24s-30 9-35 24z"
                    fill="#2f2420"
                />

                <path
                    d="M98 69q8-5 16 0M126 69q8-5 16 0"
                    stroke="#2f2420"
                    strokeWidth="2.4"
                    fill="none"
                    strokeLinecap="round"
                />

                <ellipse className="eye" cx="106" cy="80" rx="3.6" ry="4.4" fill="#2b1d17" />
                <ellipse className="eye" cx="134" cy="80" rx="3.6" ry="4.4" fill="#2b1d17" />

                <path
                    d="M120 84q-4 9 0 11"
                    stroke="#d29c7c"
                    strokeWidth="2"
                    fill="none"
                    strokeLinecap="round"
                />

                {speaking ? (
                    <ellipse
                        className="mouth"
                        cx="120"
                        cy="104"
                        rx="8"
                        ry="4.5"
                        fill="#8f3a3a"
                    />
                ) : (
                    <path
                        d="M110 102q10 8 20 0"
                        stroke="#8f3a3a"
                        strokeWidth="2.6"
                        fill="none"
                        strokeLinecap="round"
                    />
                )}
            </g>
        </svg>
    );
}


// ==========================================
// 4. LOGIN COMPONENT
// ==========================================

function Login() {

    const signInWithProvider = async (provider) => {
        try {
            const { error } = await sb.auth.signInWithOAuth({
                provider,
                options: {
                    redirectTo: window.location.origin
                }
            });

            if (error) {
                console.error("OAuth error:", error);
                alert(error.message);
            }

        } catch (err) {
            console.error("Login error:", err);
            alert(err.message);
        }
    };

    return (
        <div className="login-screen">
            <div className="login-card">

                <div className="login-logo">
                    <img
                        src="/assets/logo.svg"
                        alt="AI Interviewer Logo"
                    />
                </div>

                <h2>Meet Your Next Interviewer.</h2>

                <p className="login-description">
                    Practice smarter. Think deeper.
                    Let AI help you become interview-ready.
                </p>

                <div className="login-actions">

                    <button
                        type="button"
                        className="login-google"
                        onClick={() => signInWithProvider("google")}
                    >
                        Continue with Google
                    </button>

                    <button
                        type="button"
                        className="login-github"
                        onClick={() => signInWithProvider("github")}
                    >
                        Continue with GitHub
                    </button>

                </div>

                <div className="login-footer">
                    Powered by AI Interviewer
                    <br />
                    Your practice space. Your next opportunity.
                </div>

            </div>
        </div>
    );
}


// ==========================================
// 5. INTERVIEW SETUP COMPONENT
// ==========================================

function Setup({ onStart, onReport }) {

    const [level, setLevel] = useState(2);
    const [topics, setTopics] = useState([]);
    const [num, setNum] = useState(5);
    const [profile, setProfile] = useState("");

    const [cam, setCam] = useState(true);
    const [voice, setVoice] = useState(true);
    const [past, setPast] = useState([]);

    useEffect(() => {
        api("/interview/history")
            .then(setPast)
            .catch(() => {});
    }, []);

    const tog = t => {
        setTopics(x =>
            x.includes(t)
                ? x.filter(y => y !== t)
                : [...x, t]
        );
    };

    const open = async id => {
        try {
            onReport(await api("/interview/report/" + id));
        } catch (e) {
            alert(e.message);
        }
    };

    return (
        <main className="setup-page">

            <div className="setup-container">

                <div className="setup-heading">
                    <span className="setup-eyebrow">
                        AI INTERVIEWER
                    </span>

                    <h2>Build your interview</h2>

                    <p>
                        Customize your session and get ready to practice.
                    </p>
                </div>

                <section className="panel setup-panel">

                    <div className="setup-section">
                        <strong>Choose your difficulty</strong>

                        <div className="grid levels setup-levels">
                            {[1, 2, 3].map(n => (
                                <div
                                    key={n}
                                    className={"lv" + (level === n ? " on" : "")}
                                    onClick={() => setLevel(n)}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={e =>
                                        e.key === "Enter" && setLevel(n)
                                    }
                                >
                                    {LV[n]}
                                    <small>{LVD[n]}</small>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="setup-section">
                        <strong>Select interview topics</strong>
                        <span className="sub">
                            (None selected = all topics)
                        </span>

                        <div className="chips setup-chips">
                            {TOPICS.map(t => (
                                <span
                                    key={t}
                                    className={
                                        "chip btn" +
                                        (topics.includes(t) ? " on" : "")
                                    }
                                    onClick={() => tog(t)}
                                >
                                    {t}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="setup-section">
                        <strong>Number of questions</strong>

                        <div className="chips setup-chips">
                            {[3, 5, 8].map(n => (
                                <span
                                    key={n}
                                    className={
                                        "chip btn" +
                                        (num === n ? " on" : "")
                                    }
                                    onClick={() => setNum(n)}
                                >
                                    {n}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="setup-section">
                        <strong>Your background</strong>
                        <span className="sub">(Optional)</span>

                        <textarea
                            className="setup-textarea"
                            rows="4"
                            value={profile}
                            onChange={e => setProfile(e.target.value)}
                            placeholder="Mention your skills, projects, experience, or paste your resume text..."
                        />
                    </div>

                    <div className="setup-section setup-options">
                        <strong>Interview preferences</strong>

                        <label className="setup-option">
                            <input
                                type="checkbox"
                                checked={cam}
                                onChange={e => setCam(e.target.checked)}
                            />
                            <span>Use my camera and microphone</span>
                        </label>

                        <label className="setup-option">
                            <input
                                type="checkbox"
                                checked={voice}
                                onChange={e => setVoice(e.target.checked)}
                            />
                            <span>Let the interviewer speak out loud</span>
                        </label>
                    </div>

                    <button
                        className="setup-start"
                        onClick={() =>
                            onStart({ level, topics, num, profile, cam, voice })
                        }
                    >
                        Start interview ΓåÆ
                    </button>

                </section>

                {past.length > 0 && (
                    <section className="panel setup-history">

                        <h3>Previous interviews</h3>

                        {past.map(p => (
                            <div
                                key={p.id}
                                className="hist"
                                onClick={() =>
                                    p.score != null && open(p.id)
                                }
                            >
                                <span>
                                    {new Date(p.created_at).toLocaleString()}
                                    {" ┬╖ "}
                                    {LV[p.difficulty]}
                                </span>

                                <span>
                                    {p.score != null
                                        ? p.score + "/10"
                                        : p.status}
                                </span>
                            </div>
                        ))}

                    </section>
                )}

            </div>
        </main>
    );
}


function Room({cfg,onFinish}){
    const [msgs,setMsgs]=useState([]),[input,setInput]=useState(""),[code,setCode]=useState(""),[tab,setTab]=useState("text");
    const [busy,setBusy]=useState(false),[speaking,setSpeaking]=useState(false),[listening,setListening]=useState(false);
    const [finishing,setFinishing]=useState(false),[prog,setProg]=useState({asked:0,max:cfg.num,level:cfg.level}),[secs,setSecs]=useState(0),[done,setDone]=useState(false);
    const [voice,setVoice]=useState(cfg.voice),[camOn,setCamOn]=useState(false),[micOn,setMicOn]=useState(false),[auto,setAuto]=useState(true),[lvl,setLvl]=useState(0);
    const sid=useRef(null),stream=useRef(null),vid=useRef(null),rec=useRef(null),fin=useRef(""),sil=useRef(null),end=useRef(null),sendRef=useRef(),voiceRef=useRef(cfg.voice),listRef=useRef(false);
    voiceRef.current=voice;
    const push=(who,text,tag)=>{setMsgs(m=>[...m,{who,text,tag}]);if(who==="ai")speak(text)};
    useEffect(()=>{end.current&&end.current.scrollIntoView({block:"end"})},[msgs]);
  
    function speak(text){
      if(!voiceRef.current||!window.speechSynthesis)return; stopListen(); speechSynthesis.cancel();
      const parts=(text.replace(/```[\s\S]*?```/g," code ").match(/[^.!?\n]+[.!?]*/g)||[text]).filter(p=>p.trim());
      const vs=speechSynthesis.getVoices(),v=vs.find(x=>/^en/i.test(x.lang)&&/Google|Natural|Samantha|Daniel/i.test(x.name))||vs.find(x=>/^en/i.test(x.lang));
      const ka=setInterval(()=>{if(speechSynthesis.speaking){speechSynthesis.pause();speechSynthesis.resume()}},10000);   // Chrome stops long speech without this
      const guard=setTimeout(()=>{setSpeaking(false);clearInterval(ka)},Math.min(90000,text.length*90+4000));        // never stay stuck "speaking"
      parts.forEach((p,i)=>{const u=new SpeechSynthesisUtterance(p.trim());if(v)u.voice=v;
        if(i===0)u.onstart=()=>setSpeaking(true);
        if(i===parts.length-1)u.onend=u.onerror=()=>{setSpeaking(false);clearInterval(ka);clearTimeout(guard)};
        speechSynthesis.speak(u)});
    }
    async function startMedia(){
      try{const s=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:true});
        stream.current=s;vid.current.srcObject=s;setCamOn(true);setMicOn(true);
        const ac=new AudioContext(),an=ac.createAnalyser();an.fftSize=256;ac.createMediaStreamSource(s).connect(an);const b=new Uint8Array(an.frequencyBinCount);
        (function tick(){if(!stream.current)return;an.getByteFrequencyData(b);setLvl(Math.min(100,b.reduce((x,y)=>x+y,0)/b.length*2.2));requestAnimationFrame(tick)})();
      }catch(e){setMsgs(m=>[...m,{who:"note",text:"Camera or microphone unavailable ("+e.name+"). You can still type."}])}
    }
    function toggleTrack(kind){const s=stream.current;if(!s)return;const t=(kind==="video"?s.getVideoTracks():s.getAudioTracks())[0];if(!t)return;t.enabled=!t.enabled;kind==="video"?setCamOn(t.enabled):setMicOn(t.enabled)}
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    function startListen(){
      if(!SR){push("note","Voice input needs Chrome or Edge. You can type instead.");return}
      if(busy)return; speechSynthesis.cancel(); setSpeaking(false); fin.current=""; setInput(""); setTab("text");
      const r=new SR();r.lang="en-US";r.continuous=true;r.interimResults=true;rec.current=r;
      r.onresult=e=>{let t="";for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i][0].transcript;e.results[i].isFinal?fin.current+=x+" ":t+=x}
        setInput((fin.current+t).trim());clearTimeout(sil.current);sil.current=setTimeout(()=>{try{r.stop()}catch(e){}},2500)};
      r.onend=()=>{listRef.current=false;setListening(false);if(autoRef.current&&fin.current.trim())sendRef.current(fin.current.trim())};
      r.onerror=e=>{if(!["no-speech","aborted"].includes(e.error))push("note","Voice error: "+e.error)};
      r.start();listRef.current=true;setListening(true);
    }
    const autoRef=useRef(true);autoRef.current=auto;
    function stopListen(){clearTimeout(sil.current);if(rec.current&&listRef.current){try{rec.current.stop()}catch(e){}}}
    async function send(override){
      let t=(typeof override==="string"?override:input).trim();const c=code.trim();
      if(tab==="code"&&c)t=(t?t+"\n\n":"")+"```python\n"+c+"\n```";
      if(!t||busy)return; stopListen();setBusy(true);setInput("");setCode("");push("me",t);
      for(let a=0;a<3;a++){   // the server undoes a failed turn, so retrying is safe
        try{const r=await api("/interview/answer",{session_id:sid.current,answer:t});setProg({asked:r.asked,max:r.max_q,level:r.level});if(r.done)setDone(true);push("ai",r.message,r.assessed);break}
        catch(e){if(/busy|too long|Failed to fetch/i.test(e.message)&&a<2){push("note","The AI is busy, retryingΓÇª");await new Promise(r=>setTimeout(r,4000*(a+1)))}
          else{push("note","Error: "+e.message+" - press Send again.");setInput(t);break}}
      }
      setBusy(false);
    }
    sendRef.current=send;
    async function finish(){
      if(!sid.current){push("note","The interview hasn't started yet.");return}
      stopListen();speechSynthesis.cancel();setSpeaking(false);setBusy(true);setFinishing(true);
      push("note","Preparing your feedbackΓÇª this can take up to a minute.");
      for(let a=0;a<3;a++){
        try{const r=await api("/interview/finish/"+sid.current,{},120000);cleanup();onFinish(r);return}
        catch(e){if(/busy|too long|Failed to fetch/i.test(e.message)&&a<2){await new Promise(r=>setTimeout(r,4000*(a+1)))}
          else{push("note","Could not create feedback: "+e.message+". Press Finish again.");break}}
      }
      setBusy(false);setFinishing(false);
    }
    function cleanup(){speechSynthesis.cancel();if(stream.current){stream.current.getTracks().forEach(t=>t.stop());stream.current=null}}
    useEffect(()=>{
      (async()=>{
        if(cfg.cam)await startMedia();
        try{const r=await api("/interview/start",{role:"Python Developer",level:cfg.level,topics:cfg.topics,num_questions:cfg.num,profile:cfg.profile});
          sid.current=r.session_id;setProg({asked:r.asked,max:r.max_q,level:r.level});push("ai",r.message)}
        catch(e){push("note","Could not start: "+e.message)}
      })();
      const t=setInterval(()=>setSecs(s=>s+1),1000);return()=>{clearInterval(t);cleanup()};
    },[]);
  
    const status=speaking?"speakingΓÇª":listening?"listeningΓÇª":busy?"thinkingΓÇª":"your turn";
    return(<div>
      <div className="bar">
        <span className="chip">Question {Math.min(prog.asked,prog.max)} of {prog.max}</span>
        <div className="prog"><i style={{width:Math.min(100,prog.asked/prog.max*100)+"%"}}/></div>
        <span className="chip">{LV[prog.level]} (adapts)</span><span className="chip">{fmt(secs)}</span>
      </div>
      <div className="room">
        <div>
          <div className="tiles">
            <div className={"tile"+(speaking?" live":"")}><Avatar speaking={speaking}/><span className="tag">Alex ┬╖ {status}</span></div>
            <div className={"tile"+(listening?" live":"")}><video ref={vid} autoPlay muted playsInline/>
              {!camOn&&<div className="novid">{cfg.cam?"Camera off":"Camera not used"}</div>}
              <span className="tag">You</span><span className="meter"><i style={{width:lvl+"%"}}/></span></div>
          </div>
          <div className="ctrl">
            <button className={"ghost"+(camOn?" on":"")} onClick={()=>toggleTrack("video")}>Camera</button>
            <button className={"ghost"+(micOn?" on":"")} onClick={()=>toggleTrack("audio")}>Mic</button>
            <button className={"ghost"+(voice?" on":"")} onClick={()=>{setVoice(v=>!v);speechSynthesis.cancel();setSpeaking(false)}}>AI voice</button>
          </div>
        </div>
        <div className="chat">
          <div className="msgs" aria-live="polite">{msgs.map((m,i)=><div key={i} className={"m "+(m.who==="me"?"me":m.who==="note"?"note":"")}>{m.text}{m.tag&&<div className="sub" style={{fontSize:".78rem",marginTop:6}}>Assessment of your last answer: {m.tag.verdict} ({m.tag.score}/10)</div>}</div>)}<div ref={end}/></div>
          {done&&<div className="big">That was the last question. Click ΓÇ£Finish and get feedbackΓÇ¥ when you're ready.</div>}
          <div className="compose">
            <div className="chips" style={{margin:"0 0 6px"}}>
              <span className={"chip btn"+(tab==="text"?" on":"")} onClick={()=>setTab("text")}>Answer</span>
              <span className={"chip btn"+(tab==="code"?" on":"")} onClick={()=>setTab("code")}>Code editor</span></div>
            {tab==="code"&&<textarea className="code" value={code} onChange={e=>setCode(e.target.value)} placeholder="Write your Python here, then press SendΓÇª" spellCheck="false"/>}
            <textarea rows="3" value={input} onChange={e=>setInput(e.target.value)} style={{marginTop:tab==="code"?6:0}}
              onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}}} placeholder={tab==="code"?"Optional: explain your codeΓÇª":"Type your answer, or press SpeakΓÇª"}/>
            <div className="row">
              <button className={"ghost"+(listening?" on":"")} onClick={()=>listening?stopListen():startListen()}>{listening?"ListeningΓÇª (stop)":"Speak"}</button>
              <button onClick={()=>send()} disabled={busy}>Send</button>
              <button className="ghost" onClick={finish} disabled={busy}>{finishing?"Preparing feedbackΓÇª":"Finish and get feedback"}</button>
              <span className="opt" style={{margin:0}}><input type="checkbox" id="au" checked={auto} onChange={e=>setAuto(e.target.checked)}/><label htmlFor="au">Auto-send when I stop talking</label></span>
            </div>
          </div>
        </div>
      </div>
    </div>);
  }


// ==========================================
// 7. INTERVIEW REPORT
// ==========================================

function Report({r,onNew}){
    const S=x=>typeof x==="string"?x:x&&typeof x==="object"?Object.values(x).join(" - "):String(x==null?"":x);
    const A=a=>Array.isArray(a)?a:a?[a]:[];
    const skills=r&&r.skills&&typeof r.skills==="object"&&!Array.isArray(r.skills)?Object.entries(r.skills):[];
    const dl=()=>{
      const t=`Interview report
  Score: ${S(r.overall_score)}/10
  
  ${S(r.summary)}
  
  Strengths:
  - ${A(r.strengths).map(S).join("\n- ")}
  
  Gaps:
  - ${A(r.gaps).map(S).join("\n- ")}
  
  Study plan:
  - ${A(r.study_plan).map(S).join("\n- ")}
  `;
      const a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob([t],{type:"text/plain"}));
      a.download="interview-report.txt";
      a.click();
    };
    const L=a=><ul>{A(a).map((x,i)=><li key={i}>{S(x)}</li>)}</ul>;
    return(
      <div className="report">
        <h2 style={{marginTop:0}}>Score: {S(r.overall_score)}/10</h2>
        <p>{S(r.summary)}</p>
        {skills.length>0&&<>
          <h3>Skills</h3>
          {skills.map(([k,v])=>{
            const n=Math.max(0,Math.min(10,Number(v)||0));
            return <div className="skill" key={k}>
              <span>{k}</span>
              <span className="b"><i style={{width:n*10+"%"}}/></span>
              <span>{n}</span>
            </div>;
          })}
        </>}
        <h3>Strengths</h3>{L(r.strengths)}
        <h3>Gaps</h3>{L(r.gaps)}
        <h3>Study plan</h3>{L(r.study_plan)}
        <div className="row">
          <button onClick={onNew}>New interview</button>
          <button className="ghost" onClick={dl}>Download report</button>
        </div>
      </div>
    );
  }
  
// IMPORTANT:
// Paste your COMPLETE original Report() function here.
// Keep its score, skills, strengths, gaps,
// study plan and download functionality.


// ==========================================
// 8. MAIN APP COMPONENT
// ==========================================

function App() {

    const [user, setUser] = useState(null);
    const [ready, setReady] = useState(false);

    const [screen, setScreen] = useState("setup");
    const [cfg, setCfg] = useState(null);
    const [rep, setRep] = useState(null);

    useEffect(() => {

        let mounted = true;

        const {
            data: { subscription }
        } = sb.auth.onAuthStateChange((event, session) => {

            if (!mounted) return;

            TOKEN = session?.access_token ?? null;
            setUser(session?.user ?? null);
            setReady(true);
        });

        sb.auth.getSession().then(({ data, error }) => {

            if (!mounted) return;

            if (error) {
                console.error("Session error:", error.message);
            }

            TOKEN = data.session?.access_token ?? null;
            setUser(data.session?.user ?? null);
            setReady(true);
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };

    }, []);

    if (!ready) {
        return (
            <div className="loading">
                Checking login...
            </div>
        );
    }

    if (!user) {
        return <Login />;
    }

    return (
        <>
            <header>
                <div>
                    <h1>Python Developer Interview</h1>
                    <p className="sub">
                        Signed in as {user.email}
                    </p>
                </div>

                <button
                    className="ghost"
                    onClick={async () => {
                        const { error } = await sb.auth.signOut();

                        if (error) {
                            alert(error.message);
                        }
                    }}
                >
                    Sign out
                </button>
            </header>

            <main className="setup-page">

                {screen === "setup" && (
                    <Setup
                        onStart={c => {
                            setCfg(c);
                            setScreen("room");
                        }}
                        onReport={r => {
                            setRep(r);
                            setScreen("report");
                        }}
                    />
                )}

                {screen === "room" && (
                    <Room
                        cfg={cfg}
                        onFinish={r => {
                            setRep(r);
                            setScreen("report");
                        }}
                    />
                )}

                {screen === "report" && (
                    <Report
                        r={rep}
                        onNew={() => {
                            setRep(null);
                            setCfg(null);
                            setScreen("setup");
                        }}
                    />
                )}

            </main>
        </>
    );
}


// ==========================================
// 9. ERROR BOUNDARY
// ==========================================

class Boundary extends React.Component {

    constructor(props) {
        super(props);
        this.state = { err: null };
    }

    static getDerivedStateFromError(error) {
        return { err: error };
    }

    render() {

        if (this.state.err) {
            return (
                <div className="panel">
                    <h2>Something went wrong</h2>

                    <p className="sub">
                        {String(
                            this.state.err.message || this.state.err
                        )}
                    </p>

                    <button onClick={() => location.reload()}>
                        Reload
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}


// ==========================================
// 10. RENDER APPLICATION
// ==========================================

console.log("AI Interviewer app.js loaded");

ReactDOM.createRoot(
    document.getElementById("root")
).render(
    <Boundary>
        <App />
    </Boundary>
);
