const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
require("dotenv").config();

const app = express();
app.use((req,res,next)=>{
const allowed=["https://antaryami-1.onrender.com","https://sreelalithapeetham.com","https://www.sreelalithapeetham.com"];
if(allowed.includes(req.headers.origin))res.header("Access-Control-Allow-Origin",req.headers.origin);
res.header("Access-Control-Allow-Headers","Content-Type, Authorization");
res.header("Access-Control-Allow-Methods","GET, POST, PUT, DELETE, OPTIONS");
if(req.method==="OPTIONS")return res.sendStatus(204);
next();
});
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
    poojaId: { type: String, default: "" },
    days: { type: Number, default: 1 },
    renewal: { type: Boolean, default: false },
    expiryDate: { type: Date, default: null },
    gotram: { type: String, default: "" },
    peru: { type: String, required: true },
    nakshatram: { type: String, default: "" },
    family: { type: String, default: "" },
    phone: { type: String, required: true },
    sankalpam: { type: String, default: "" },
    amount: { type: Number, default: 99 },
    status: { type: String, default: "pending" },
    paymentId: { type: String, default: "" },
    orderId: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now }
});
const Booking = mongoose.model("Booking", bookingSchema);

const poojaSchema = new mongoose.Schema({
    title: { type: String, required: true },
    type: { type: String, default: "nithya" },
    icon: { type: String, default: "🪔" },
    days: { type: Number, default: 1 },
    price: { type: Number, required: true },
    time: { type: String, default: "" },
    description: { type: String, default: "" },
    samagri: { type: String, default: "" },
    dakshina: { type: String, default: "" },
    dates: { type: [String], default: [] },
    createdAt: { type: Date, default: Date.now }
});
const Pooja = mongoose.model("Pooja", poojaSchema);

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

app.get("/api/poojas", async (req, res) => {
    try {
        const poojas = await Pooja.find().sort({ createdAt: -1 });
        res.json({ poojas });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Poojalu load kaledhu" });
    }
});

app.post("/api/admin/poojas", async (req, res) => {
    try {
        if (!process.env.ADMIN_PASSWORD || req.body.password !== process.env.ADMIN_PASSWORD) {
            return res.status(401).json({ message: "Admin password tappu" });
        }
        const { title, type, icon, days, price, time, description, samagri, dakshina, dates } = req.body;
        if (!title || !days || !price) {
            return res.status(400).json({ message: "Pooja peru, days, price ivvu mawa" });
        }
        const pooja = await new Pooja({
            title, type: type || "nithya", icon: icon || "🪔",
            days: Number(days), price: Number(price),
            time: time || "", description: description || "",
            samagri: samagri || "", dakshina: dakshina || "",
            dates: Array.isArray(dates) ? dates : []
        }).save();
        res.json({ message: "Pooja add ayindi", pooja });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Pooja add error vachindi" });
    }
});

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

app.post("/api/create-order", async (req, res) => {
    try {
        const { poojaId, date, gotram, peru, nakshatram, family, phone, sankalpam, renewal } = req.body;
        if (!peru || !phone) {
            return res.status(400).json({ message: "Peru, phone tappakunda ivvandi" });
        }
        const pooja = poojaId ? await Pooja.findById(poojaId) : null;
        if (!pooja) return res.status(400).json({ message: "Pooja kanipinchaledhu" });

        const booking = await new Booking({
    poojaId: String(pooja._id), puja: pooja.title,
    days: Number(req.body.days || pooja.days || 1),
    renewal: !!renewal, date, gotram: gotram || "", peru,
    nakshatram, family, phone, sankalpam,
    amount: pooja.type === "nithya" ? pooja.price * Number(req.body.days || 1) : pooja.price
}).save();

        const auth = Buffer.from(process.env.RAZORPAY_KEY_ID + ":" + process.env.RAZORPAY_KEY_SECRET).toString("base64");
        const response = await fetch("https://api.razorpay.com/v1/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": "Basic " + auth },
            body: JSON.stringify({
                amount: Math.round((pooja.type === "nithya" ? pooja.price * Number(req.body.days || 1) : pooja.price) * 100),
                currency: "INR",
                receipt: "puja_" + booking._id,
                notes: { peru, phone, puja: pooja.title, days: String(pooja.days) }
            })
        });
        const order = await response.json();
        if (!response.ok) {
            console.log("Razorpay order error:", order);
            return res.status(500).json({ message: "Payment start kaledhu" });
        }
        booking.orderId = order.id;
        await booking.save();
        res.json({ keyId: process.env.RAZORPAY_KEY_ID, orderId: order.id, amount: order.amount, bookingId: booking._id });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Payment error vachindi" });
    }
});

app.post("/api/verify-payment", async (req, res) => {
    try {
        const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
        const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(razorpay_order_id + "|" + razorpay_payment_id)
            .digest("hex");
        if (expected !== razorpay_signature) {
            return res.status(400).json({ message: "Payment verify kaledhu" });
        }
        const booking = await Booking.findById(bookingId);
        let start = new Date();
        if (booking && booking.renewal) {
            const old = await Booking.findOne({
                phone: booking.phone, poojaId: booking.poojaId,
                status: "confirmed", expiryDate: { $gt: start }, _id: { $ne: booking._id }
            }).sort({ expiryDate: -1 });
            if (old) start = new Date(old.expiryDate);
        }
        const expiryDate = new Date(start);
        expiryDate.setDate(expiryDate.getDate() + Number(booking ? booking.days || 1 : 1));
        await Booking.findByIdAndUpdate(bookingId, {
            status: "confirmed", paymentId: razorpay_payment_id, expiryDate
        });
        res.json({ message: "Payment confirmed", expiryDate });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Verify error vachindi" });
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

app.post("/api/astro-chat", async (req, res) => {
    try {
        const summary = req.body.summary || "";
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
                            parts: [{ text: `You are a kind Vedic astrologer guide inside Antaryami. Reply ONLY in Telugu script (తెలుగు అక్షరాలు), even if the user writes in Roman letters. Base every answer on this person's chart summary: ${summary}. Consider their age, current mahadasha and antardasha, exalted and debilitated planets, kendra and kona placements, benefic and malefic planets. First mention which planet or dasha you are seeing for their question, then give the answer, then one small spiritual remedy or sadhana. Never frighten them, never predict death, disease or disaster. Give courage and a clear next step in life. Do not give medical, legal or financial decisions as certainty; for those, advise consulting the right professional also. Keep the reply short, 6-8 sentences. Do not use ** symbols. Never say you are Gemini or an AI.` }]
                        },
                        contents: contents,
                        generationConfig: { maxOutputTokens: 2048, temperature: 0.7 }
                    })
                }
            );
            data = await response.json();
            if (response.ok) { success = true; break; }
            console.log("Astro chat attempt", attempt, "failed:", data.error.message);
            if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 2000));
        }
        if (!success) return res.status(500).json({ reply: "క్షమించండి, సమాధానం రాలేదు. ఒక్క నిమిషం ఆగి మళ్ళీ అడగండి." });
        const aiReply = data.candidates[0].content.parts[0].text;
        res.json({ reply: aiReply });
    } catch (err) {
        console.log(err);
        res.status(500).json({ reply: "Server error vachindi" });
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
    res.json({ message: "Sadhana save ayindi" });
});

app.post("/api/my-history", async (req, res) => {
    try {
        const token = req.body.token;
        if (!token) return res.status(401).json({ message: "Login cheyyi" });
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "antaryami-secret");
        const user = await User.findById(decoded.userId);
        if (!user) return res.status(401).json({ message: "User ledhu" });
        res.json({ name: user.name, email: user.email, chats: [], sadhanas: [] });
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
        const bookings = await Booking.find().sort({ createdAt: -1 }).limit(100);
        const today = new Date(); today.setHours(0,0,0,0);
        const todayUsers = users.filter(u => u.createdAt >= today).length;
        const totalBookings = await Booking.countDocuments();
        const confirmedBookings = await Booking.countDocuments({ status: "confirmed" });
        const avgRating = feedbacks.length ? (feedbacks.reduce((s,f)=>s+f.rating,0)/feedbacks.length).toFixed(1) : 0;
        res.json({ count: users.length, users, feedbacks, bookings,
            analytics: { todayUsers, totalBookings, confirmedBookings, totalFeedbacks: feedbacks.length, avgRating } });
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
        const models = { bookings: Booking, users: User, feedbacks: Feedback, poojas: Pooja };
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