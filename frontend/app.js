
const { useState, useEffect, useRef } = React;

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
        const r = await fetch(API + path, {
            method: body === undefined ? "GET" : "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + TOKEN
            },
            body: body === undefined
                ? undefined
                : JSON.stringify(body),
            signal: ctl.signal
        });

        if (!r.ok) {
            let d;

            try {
                d = (await r.json()).detail;
            } catch (e) {}

            throw new Error(d || r.statusText);
        }

        return await r.json();

    } catch (e) {
        if (e.name === "AbortError") {
            throw new Error("The AI is taking too long (busy).");
        }

        throw e;

    } finally {
        clearTimeout(tm);
    }
}

const fmt = s =>
    String(Math.floor(s / 60)).padStart(2, "0") +
    ":" +
    String(s % 60).padStart(2, "0");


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
                        Start interview →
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
                                    {" · "}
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


// ==========================================
// 6. INTERVIEW ROOM
// ==========================================

// IMPORTANT:
// Paste your COMPLETE original Room() function here.
// Keep all its state, refs, speech recognition,
// camera, microphone, API calls, send(), finish(),
// cleanup(), and JSX exactly as you shared them.


// ==========================================
// 7. INTERVIEW REPORT
// ==========================================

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
