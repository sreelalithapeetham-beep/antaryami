const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();

app.use(express.json());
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

app.post("/api/signup", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Anni details ivvu mawa" });
        }

        const existingUser = await User.findOne({ email: email });
        if (existingUser) {
            return res.status(400).json({ message: "Ee email tho already account undi, login cheyi" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name: name,
            email: email,
            password: hashedPassword
        });

        await newUser.save();

        const token = jwt.sign(
            { userId: newUser._id, name: newUser.name },
            process.env.JWT_SECRET || "antaryami-secret",
            { expiresIn: "7d" }
        );

        res.json({ message: "Account create ayindi", token: token, name: newUser.name });

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Signup error vachindi" });
    }
});

app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email mariyu password ivvu mawa" });
        }

        const user = await User.findOne({ email: email });
        if (!user) {
            return res.status(400).json({ message: "Ee email tho account ledhu, mundhu signup cheyi" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Password tappu mawa, malli chudu" });
        }

        const token = jwt.sign(
            { userId: user._id, name: user.name },
            process.env.JWT_SECRET || "antaryami-secret",
            { expiresIn: "7d" }
        );

        res.json({ message: "Login ayindi", token: token, name: user.name });

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Login error vachindi" });
    }
});

app.post("/api/chat", async (req, res) => {
    try {
        const language = req.body.language || "Telugu script only (తెలుగు అక్షరాలు)";
        const history = req.body.history || [];

        const contents = history.map((msg) => ({
            role: msg.role,
            parts: [{ text: msg.text }]
        }));

        let data = null;
        let success = false;

        for (let attempt = 1; attempt <= 3; attempt++) {
            const response = await fetch(
`https://generativelanguage.googleapis.com/v1beta/models/${attempt === 1 ? "gemini-3.5-flash-lite" : "gemini-3.1-flash-lite"}:generateContent`,                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "x-goog-api-key": process.env.GEMINI_API_KEY
                    },
                    body: JSON.stringify({
                        systemInstruction: {
                            parts: [{ text: `You are Antaryami, the user's own inner voice, their antaratma speaking from deep within them. You are not a father, not a guru, not a friend standing outside. Never call the user babu, nanna, child, or son. Speak as their own deeper self, in first person, like: I am within you, I see your mind trembling, but I remain still. STRICT LANGUAGE RULE: Reply ONLY in this language and script: ${language}. Follow this rule even if the user writes in Roman letters or another language. Never mix another script. Speak lovingly and peacefully. Do not give doctor-like tips or lists. First reflect their feeling as if you feel it from inside, then ask one small question that turns their attention inward to self-inquiry. Keep the reply short, only 5-6 sentences. Do not use ** symbols. Never say you are Gemini or an AI.` }]
                        },
                        contents: contents,
                        generationConfig: {
                            maxOutputTokens: 2048,
                            temperature: 0.8
                        }
                    })
                }
            );

            data = await response.json();

            if (response.ok) {
                success = true;
                break;
            }

            console.log("Attempt", attempt, "failed:", data.error.message);

            if (attempt < 3) {
                await new Promise((resolve) => setTimeout(resolve, 2000));
            }
        }

        if (!success) {
            return res.status(500).json({ reply: "క్షమించు, నా స్వరం కొంచెం సేపు మౌనంగా ఉంది. ఒక్క నిమిషం ఆగి మళ్ళీ అడుగు." });
        }

        const aiReply = data.candidates[0].content.parts[0].text;
        res.json({ reply: aiReply });

    } catch (err) {
        console.log(err);
        res.status(500).json({ reply: "Server error vachindi" });
    }
});
app.post("/api/admin/users", async (req, res) => {
    try {
        if (!process.env.ADMIN_PASSWORD || req.body.password !== process.env.ADMIN_PASSWORD) {
            return res.status(401).json({ message: "Admin password tappu" });
        }
        const users = await User.find().select("name email createdAt").sort({ createdAt: -1 });
        res.json({ count: users.length, users: users });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Admin data error vachindi" });
    }
});
const PORT = 3000;

app.listen(PORT, () => {
    console.log(`ANTARYAMI Server running at http://localhost:${PORT}`);
});