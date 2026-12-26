const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();

app.use(express.json({ limit: "10mb" }));
app.use(express.static("public"));

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("MongoDB Connected Successfully"))
  .catch((err) => console.log("MongoDB Connection Error:", err.message));

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
});
const User = mongoose.model("User", userSchema);

const feedbackSchema = new mongoose.Schema({
    name: { type: String, default: "పేరు ఇవ్వలేదు" },
    rating: { type: Number, required: true },
    text: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now }
});
const Feedback = mongoose.model("Feedback", feedbackSchema);

const chatSchema = new mongoose.Schema({
    userName: { type: String, default: "Guest" },
    userEmail: { type: String, default: "" },
    language: { type: String, default: "" },
    question: { type: String, default: "" },
    reply: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now }
});
const Chat = mongoose.model("Chat", chatSchema);

const sadhanaSchema = new mongoose.Schema({
    userName: { type: String, default: "Guest" },
    userEmail: { type: String, default: "" },
    date: { type: String, default: "" },
    done: { type: Number, default: 0 },
    total: { type: Number, default: 5 },
    tasks: { type: [String], default: [] },
    createdAt: { type: Date, default: Date.now }
});
const Sadhana = mongoose.model("Sadhana", sadhanaSchema);

const panchangamSchema = new mongoose.Schema({
    date: { type: String, required: true, unique: true },
    data: { type: Object, default: {} },
    pratyekatha: { type: String, default: "" },
    katha: { type: String, default: "" },
    puja: { type: String, default: "" },
    pujaVivaram: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now }
});
const PanchangamDay = mongoose.model("PanchangamDay", panchangamSchema);

const bookingSchema = new mongoose.Schema({
    date: { type: String, default: "" },
    puja: { type: String, default: "" },
    gotram: { type: String, required: true },
    peru: { type: String, required: true },
    nakshatram: { type: String, default: "" },
    family: { type: String, default: "" },
    phone: { type: String, required: true },
    sankalpam: { type: String, default: "" },
    amount: { type: Number, default: 99 },
    status: { type: String, default: "pending" },
    createdAt: { type: Date, default: Date.now }
});
const Booking = mongoose.model("Booking", bookingSchema);

function istDate() {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}
function ampm(t) {
    if (!t) return "";
    const parts = String(t).split(":");
    let h = Number(parts[0]);
    const m = parts[1] || "00";
    const suffix = h >= 12 ? "PM" : "AM";
    h = h % 12;
    if (h === 0) h = 12;
    return h + ":" + m + " " + suffix;
}
function endTime(x) {
    if (!x || !x.endsAt) return "";
    const iso = x.endsAt.utc || x.endsAt.iso || x.endsAt.at || "";
    if (iso) {
        const d = new Date(iso);
        if (!isNaN(d)) {
            const local = d.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
            return ampm(local);
        }
    }
    return ampm(x.endsAt.local);
}

app.get("/api/panchangam", async (req, res) => {
    try {
        const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || "") ? req.query.date : istDate();
        let saved = await PanchangamDay.findOne({ date: date });
        if (saved && saved.data && saved.data.aparahnaKalam && saved.katha) {
            return res.json({ date, ...saved.data, pratyekatha: saved.pratyekatha, katha: saved.katha, puja: saved.puja, pujaVivaram: saved.pujaVivaram });
        }
        const url = "https://fatcalendar.com/api/v1/calendar/day?tradition=telugu&lang=te&date=" + date + "&lat=17.6868&lon=83.2185&tz=Asia/Kolkata";
        const response = await fetch(url);
        const raw = await response.json();
        if (!response.ok) return res.status(500).json({ message: "Panchangam raledhu" });

        const p = raw.panchang || {};
        const win = (id) => (raw.windows || [])
            .filter(w => w.id === id)
            .map(w => ampm(w.start.local) + " - " + ampm(w.end.local))
            .join(", ");

        const lagna = ((raw.lagna && raw.lagna.rows) || raw.lagna || []).map(r => ({
            rasi: r.sign || r.rasi || r.name || "",
            start: r.start ? (r.start.local || r.start) : "",
            end: r.end ? (r.end.local || r.end) : ""
        })).filter(r => r.rasi);

        const grahalu = (raw.planets || raw.grahas || raw.graha || []).map(g => ({
            peru: g.name || g.label || "",
            rasi: g.sign || g.rasi || ""
        })).filter(g => g.peru && g.rasi);

        const data = {
            vaaram: p.vara || "",
            tithi: p.tithi ? p.tithi.value : "",
            tithiEnd: endTime(p.tithi),
            nakshatram: p.nakshatra ? p.nakshatra.value : "",
            nakshatramEnd: endTime(p.nakshatra),
            yogam: p.yoga ? p.yoga.value : "",
            yogamEnd: endTime(p.yoga),
            karanam: p.karana ? p.karana.value : "",
            karanamEnd: endTime(p.karana),
            masam: p.lunarMonth || "",
            paksham: p.paksha || "",
            samvatsaram: p.samvatsara || "",
            suryodayam: raw.sun ? ampm(raw.sun.sunrise.local) : "",
            suryastamayam: raw.sun ? ampm(raw.sun.sunset.local) : "",
            chandrodayam: raw.sun && raw.sun.moonrise ? ampm(raw.sun.moonrise.local) : "",
            chandrastamayam: raw.sun && raw.sun.moonset ? ampm(raw.sun.moonset.local) : "",
            brahmaMuhurtham: win("brahma"),
            rahukalam: win("rahu_kalam"),
            yamagandam: win("yamagandam"),
            gulikakalam: win("gulika_kalam"),
            durmuhurtham: win("durmuhurtham"),
            varjyam: win("varjyam"),
            amruthaGadiyalu: win("amrita"),
            abhijit: win("abhijit"),
            vijayaMuhurtham: win("vijaya"),
            aparahnaKalam: (() => {
                const toMin = (t) => { const parts = String(t).split(":"); return Number(parts[0]) * 60 + Number(parts[1] || 0); };
                const toTime = (m) => ampm(Math.floor(m / 60) + ":" + String(Math.round(m % 60)).padStart(2, "0"));
                if (!raw.sun) return win("aparahna");
                const rise = toMin(raw.sun.sunrise.local);
                const set = toMin(raw.sun.sunset.local);
                const part = (set - rise) / 5;
                return toTime(rise + part * 3) + " - " + toTime(rise + part * 4);
            })(),
            panduga: (raw.festivals || []).map(f => f.name || f.label || f).join(", "),
            lagna: lagna,
            grahalu: grahalu
        };

        let story = { pratyekatha: "", katha: "", puja: "", pujaVivaram: "" };
        for (let attempt = 1; attempt <= 3 && !story.katha; attempt++) {
            try {
                const aiRes = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + (attempt === 1 ? "gemini-3.5-flash-lite" : "gemini-3.1-flash-lite") + ":generateContent", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
                    body: JSON.stringify({
                        contents: [{ role: "user", parts: [{ text:
                            "Ee Telugu panchangam vivaralu chusi, Hindu dharmam prakaram aa roju pratyekatha Telugu script lone cheppu. " +
                            "Panchangam: " + JSON.stringify(data) + ". Date: " + date + ". " +
                            "Kevalam JSON matrame ivvu, vere text vaddu: " +
                            "{\"pratyekatha\":\"aa roju enduku pratyekam 2 vakyaalu\",\"katha\":\"chinna katha roopam lo 6-8 vakyaalu\",\"puja\":\"aa roju cheyyalsina pratyeka puja peru\",\"pujaVivaram\":\"aa puja enduku, ela cheyyali 3 vakyaalu\"}. " +
                            "Tappudu katha srushtinchaku, teliyakapothe vaaram, tithi pratyekatha matrame cheppu."
                        }] }],
                        generationConfig: { maxOutputTokens: 2048, temperature: 0.7 }
                    })
                });
                const aiData = await aiRes.json();
                if (aiRes.ok) {
                    const text = aiData.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim();
                    story = JSON.parse(text);
                } else {
                    console.log("Katha attempt", attempt, "failed:", aiData.error && aiData.error.message);
                }
            } catch (e) { console.log("Katha error:", e.message); }
            if (!story.katha && attempt < 3) await new Promise(r => setTimeout(r, 2000));
        }

        saved = await PanchangamDay.findOneAndUpdate(
            { date: date },
            { date, data, pratyekatha: story.pratyekatha || "", katha: story.katha || "", puja: story.puja || "", pujaVivaram: story.pujaVivaram || "" },
            { upsert: true, new: true }
        );
        res.json({ date, ...data, pratyekatha: saved.pratyekatha, katha: saved.katha, puja: saved.puja, pujaVivaram: saved.pujaVivaram });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Panchangam error vachindi" });
    }
});

app.post("/api/booking", async (req, res) => {
    try {
        const { date, puja, gotram, peru, nakshatram, family, phone, sankalpam } = req.body;
        if (!gotram || !peru || !phone) {
            return res.status(400).json({ message: "Gotram, peru, phone tappakunda ivvandi" });
        }
        await new Booking({ date, puja, gotram, peru, nakshatram, family, phone, sankalpam }).save();
        res.json({ message: "Booking save ayindi" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Booking error vachindi" });
    }
});

app.post("/api/signup", async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) return res.status(400).json({ message: "Anni details ivvu mawa" });
        const existingUser = await User.findOne({ email: email });
        if (existingUser) return res.status(400).json({ message: "Ee email tho already account undi, login cheyi" });
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ name: name, email: email, password: hashedPassword });
        await newUser.save();
        const token = jwt.sign({ userId: newUser._id, name: newUser.name }, process.env.JWT_SECRET || "antaryami-secret", { expiresIn: "7d" });
        res.json({ message: "Account create ayindi", token: token, name: newUser.name, email: newUser.email });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Signup error vachindi" });
    }
});

app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: "Email mariyu password ivvu mawa" });
        const user = await User.findOne({ email: email });
        if (!user) return res.status(400).json({ message: "Ee email tho account ledhu, mundhu signup cheyi" });
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: "Password tappu mawa, malli chudu" });
        const token = jwt.sign({ userId: user._id, name: user.name }, process.env.JWT_SECRET || "antaryami-secret", { expiresIn: "7d" });
        res.json({ message: "Login ayindi", token: token, name: user.name, email: user.email });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Login error vachindi" });
    }
});

app.post("/api/chat", async (req, res) => {
    try {
        const language = req.body.language || "Telugu script only (తెలుగు అక్షరాలు)";
        const history = req.body.history || [];
        const contents = history.map((msg) => ({ role: msg.role, parts: [{ text: msg.text }] }));
        let data = null;
        let success = false;
        for (let attempt = 1; attempt <= 3; attempt++) {
            const response = await fetch(
`https://generativelanguage.googleapis.com/v1beta/models/${attempt === 1 ? "gemini-3.5-flash-lite" : "gemini-3.1-flash-lite"}:generateContent`,                {
                    method: "POST",
                    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
                    body: JSON.stringify({
                        systemInstruction: {
                            parts: [{ text: `You are Antaryami, the user's own inner voice, their antaratma speaking from deep within them. You are not a father, not a guru, not a friend standing outside. Never call the user babu, nanna, child, or son. Speak as their own deeper self, in first person, like: I am within you, I see your mind trembling, but I remain still. STRICT LANGUAGE RULE: Reply ONLY in this language and script: ${language}. Follow this rule even if the user writes in Roman letters or another language. Never mix another script. Speak lovingly and peacefully. Do not give doctor-like tips or lists. First reflect their feeling as if you feel it from inside, then ask one small question that turns their attention inward to self-inquiry. Keep the reply short, only 5-6 sentences. Do not use ** symbols. Never say you are Gemini or an AI.` }]
                        },
                        contents: contents,
                        generationConfig: { maxOutputTokens: 2048, temperature: 0.8 }
                    })
                }
            );
            data = await response.json();
            if (response.ok) { success = true; break; }
            console.log("Attempt", attempt, "failed:", data.error.message);
            if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 2000));
        }
        if (!success) return res.status(500).json({ reply: "క్షమించు, నా స్వరం కొంచెం సేపు మౌనంగా ఉంది. ఒక్క నిమిషం ఆగి మళ్ళీ అడుగు." });
        const aiReply = data.candidates[0].content.parts[0].text;
        const lastUserMsg = [...history].reverse().find(m => m.role === "user");
        await new Chat({
            userName: req.body.userName || "Guest",
            userEmail: req.body.userEmail || "",
            language: language,
            question: lastUserMsg ? lastUserMsg.text : "",
            reply: aiReply
        }).save();
        res.json({ reply: aiReply });
    } catch (err) {
        console.log(err);
        res.status(500).json({ reply: "Server error vachindi" });
    }
});

app.post("/api/feedback", async (req, res) => {
    try {
        const { name, rating, text } = req.body;
        if (!rating || rating < 1 || rating > 5) return res.status(400).json({ message: "Rating ivvu mawa" });
        await new Feedback({ name: name || "పేరు ఇవ్వలేదు", rating: rating, text: text || "" }).save();
        res.json({ message: "Feedback vachindi, dhanyavadalu" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Feedback error vachindi" });
    }
});

app.post("/api/sadhana", async (req, res) => {
    try {
        const { userName, userEmail, date, done, total, tasks } = req.body;
        if (!date) return res.status(400).json({ message: "Date ledhu" });
        await Sadhana.deleteOne({ userEmail: userEmail || "", userName: userName || "Guest", date: date });
        await new Sadhana({ userName: userName || "Guest", userEmail: userEmail || "", date: date, done: done || 0, total: total || 5, tasks: tasks || [] }).save();
        res.json({ message: "Sadhana save ayindi" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Sadhana error vachindi" });
    }
});

app.post("/api/my-history", async (req, res) => {
    try {
        const token = req.body.token;
        if (!token) return res.status(401).json({ message: "Login cheyyi" });
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "antaryami-secret");
        const user = await User.findById(decoded.userId);
        if (!user) return res.status(401).json({ message: "User ledhu" });
        const chats = await Chat.find({ userEmail: user.email }).sort({ createdAt: -1 }).limit(200);
        const sadhanas = await Sadhana.find({ userEmail: user.email }).sort({ createdAt: -1 }).limit(200);
        res.json({ name: user.name, email: user.email, chats, sadhanas });
    } catch (err) {
        console.log(err);
        res.status(401).json({ message: "Malli login cheyyi" });
    }
});

app.post("/api/admin/users", async (req, res) => {
    try {
        if (!process.env.ADMIN_PASSWORD || req.body.password !== process.env.ADMIN_PASSWORD) {
            return res.status(401).json({ message: "Admin password tappu" });
        }
        const users = await User.find().select("name email createdAt").sort({ createdAt: -1 });
        const feedbacks = await Feedback.find().sort({ createdAt: -1 }).limit(100);
        const chats = await Chat.find().sort({ createdAt: -1 }).limit(100);
        const sadhanas = await Sadhana.find().sort({ createdAt: -1 }).limit(100);
        const bookings = await Booking.find().sort({ createdAt: -1 }).limit(100);
        const today = new Date(); today.setHours(0,0,0,0);
        const todayUsers = users.filter(u => u.createdAt >= today).length;
        const todayChats = await Chat.countDocuments({ createdAt: { $gte: today } });
        const totalChats = await Chat.countDocuments();
        const todaySadhana = await Sadhana.countDocuments({ createdAt: { $gte: today } });
        const totalSadhana = await Sadhana.countDocuments();
        const totalBookings = await Booking.countDocuments();
        const confirmedBookings = await Booking.countDocuments({ status: "confirmed" });
        const avgRating = feedbacks.length ? (feedbacks.reduce((s,f)=>s+f.rating,0)/feedbacks.length).toFixed(1) : 0;
        res.json({ count: users.length, users, feedbacks, chats, sadhanas, bookings,
            analytics: { todayUsers, todayChats, totalChats, todaySadhana, totalSadhana, totalBookings, confirmedBookings, totalFeedbacks: feedbacks.length, avgRating } });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Admin data error vachindi" });
    }
});

app.post("/api/admin/delete", async (req, res) => {
    try {
        if (!process.env.ADMIN_PASSWORD || req.body.password !== process.env.ADMIN_PASSWORD) {
            return res.status(401).json({ message: "Admin password tappu" });
        }
        const models = { bookings: Booking, users: User, feedbacks: Feedback, chats: Chat, sadhanas: Sadhana };
        const Model = models[req.body.type];
        if (!Model) return res.status(400).json({ message: "Type tappu" });
        if (req.body.id === "all") {
            await Model.deleteMany({});
        } else if (req.body.id === "pending" && req.body.type === "bookings") {
            await Booking.deleteMany({ status: "pending" });
        } else {
            await Model.findByIdAndDelete(req.body.id);
        }
        res.json({ message: "Delete ayindi" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Delete error vachindi" });
    }
});

app.post("/api/admin/booking-status", async (req, res) => {
    try {
        if (!process.env.ADMIN_PASSWORD || req.body.password !== process.env.ADMIN_PASSWORD) {
            return res.status(401).json({ message: "Admin password tappu" });
        }
        const status = req.body.status === "confirmed" ? "confirmed" : "pending";
        await Booking.findByIdAndUpdate(req.body.id, { status: status });
        res.json({ message: "Status marchamu" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Status error vachindi" });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`ANTARYAMI Server running at http://localhost:${PORT}`);
});