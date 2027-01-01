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
    userEmail: { type: String, default: "" },
    days: { type: Number, default: 1 },
    schedule: { type: String, default: "daily" },
    withSamagri: { type: Boolean, default: false },
    samagriPrice: { type: Number, default: 0 },
    startDate: { type: String, default: "" },
    endDate: { type: String, default: "" },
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
    price: { type: Number, default: 0 },
    samagriPrice: { type: Number, default: 0 },
    schedule: { type: String, default: "daily" },
    time: { type: String, default: "" },
    description: { type: String, default: "" },
    samagri: { type: String, default: "" },
    dakshina: { type: String, default: "" },
    videoUrl: { type: String, default: "" },
    dates: { type: [String], default: [] },
    festivalKey: { type: String, default: "" },
    autoYear: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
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
async function userFromToken(token) {
    if (!token) return null;
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "antaryami-secret");
        return await User.findById(decoded.userId);
    } catch (e) { return null; }
}

const SPECIAL_TEMPLATES = [
{key:"sankranti",match:["makara sankranti","sankranti"],title:"మకర సంక్రాంతి పూజ",icon:"🌾",time:"ఉదయం 6 గంటలకు",samagri:"నువ్వులు, బెల్లం, పసుపు, కుంకుమ, పూలు",description:"సూర్యుడు మకర రాశిలోకి ప్రవేశించే ఈ పవిత్ర రోజున చేసే పూజతో ఇంట్లో వెలుగు, పంటల్లో సమృద్ధి, కుటుంబంలో సంతోషం కలుగుతాయని భక్తుల నమ్మకం."},
{key:"shivaratri",match:["maha shivaratri","mahashivaratri","shivaratri"],title:"మహా శివరాత్రి అభిషేకం",icon:"🔱",time:"సాయంత్రం 6 గంటలకు",samagri:"బిల్వ పత్రాలు, పాలు, తేనె, విభూతి",description:"శివునికి అత్యంత ప్రీతికరమైన రాత్రి. బిల్వార్చన, అభిషేకంతో మనసుకు శాంతి, కష్టాల నుంచి విముక్తి కలుగుతాయని చెబుతారు."},
{key:"ugadi",match:["ugadi","yugadi"],title:"ఉగాది పూజ",icon:"🌿",time:"ఉదయం 6 గంటలకు",samagri:"వేపపువ్వు, మామిడి, బెల్లం, పసుపు, కుంకుమ",description:"తెలుగు నూతన సంవత్సరం మొదటి రోజు. కొత్త ఏడాది ఆరోగ్యం, ఐశ్వర్యం, విజయాలతో మొదలవ్వాలని చేసే ప్రత్యేక పూజ."},
{key:"ramanavami",match:["rama navami","ram navami"],title:"శ్రీరామ నవమి పూజ",icon:"🏹",time:"ఉదయం 10 గంటలకు",samagri:"పానకం, వడపప్పు, తులసి, పూలు",description:"శ్రీరాముని జన్మదినం. రాముని ధర్మం, ఓర్పు, విజయం మన జీవితంలోకి రావాలని భక్తితో చేసే పూజ."},
{key:"hanuman",match:["hanuman jayanti"],title:"హనుమాన్ జయంతి పూజ",icon:"🙏",time:"ఉదయం 6 గంటలకు",samagri:"సింధూరం, తమలపాకులు, అరటిపండ్లు",description:"బలం, ధైర్యం, భక్తికి ప్రతీక అయిన ఆంజనేయుని జయంతి. భయాలు తొలగి ధైర్యం పెరగాలని చేసే పూజ."},
{key:"akshaya",match:["akshaya tritiya"],title:"అక్షయ తృతీయ పూజ",icon:"🪙",time:"ఉదయం 7 గంటలకు",samagri:"పసుపు, కుంకుమ, నాణేలు, పూలు",description:"ఈ రోజు చేసే దానం, పూజ అక్షయ ఫలితాన్ని ఇస్తుందని నమ్మకం. ఐశ్వర్యం కోసం లక్ష్మీ పూజకు విశేషమైన రోజు."},
{key:"gurupurnima",match:["guru purnima"],title:"గురు పౌర్ణమి పూజ",icon:"🌕",time:"ఉదయం 7 గంటలకు",samagri:"పూలు, పండ్లు, దక్షిణ",description:"జ్ఞానం ఇచ్చిన గురువులను స్మరించుకునే పవిత్ర రోజు. గురు అనుగ్రహంతో జీవితంలో సరైన దారి దొరుకుతుందని భావన."},
{key:"varalakshmi",match:["varalakshmi","vara lakshmi"],title:"వరలక్ష్మీ వ్రతం",icon:"🪷",time:"ఉదయం 7 గంటలకు",samagri:"పసుపు, కుంకుమ, తామర పూలు, నాణేలు",description:"అష్టైశ్వర్యాల కోసం అమ్మవారిని భక్తితో పూజించే వ్రతం. ఇంట్లో సిరిసంపదలు, సౌభాగ్యం నిలవాలని చేస్తారు."},
{key:"krishna",match:["krishna janmashtami","janmashtami","gokulashtami"],title:"శ్రీకృష్ణ జన్మాష్టమి పూజ",icon:"🦚",time:"రాత్రి 8 గంటలకు",samagri:"వెన్న, తులసి, పాలు, పండ్లు",description:"చిన్ని కృష్ణుని జన్మదినం. కృష్ణుని లీలలు, ప్రేమ, ఆనందం ఇంట్లో నిండాలని చేసే మధురమైన పూజ."},
{key:"vinayaka",match:["vinayaka chavithi","ganesh chaturthi","vinayaka chaturthi"],title:"వినాయక చవితి పూజ",icon:"🐘",time:"ఉదయం 7 గంటలకు",samagri:"గరిక, ఉండ్రాళ్లు, పత్రి, పండ్లు",description:"విఘ్నాలు తొలగించే విఘ్నేశ్వరుని పండుగ. కొత్త పనులు విజయవంతం అవ్వాలని మొదట వినాయకుని పూజిస్తారు."},
{key:"dasara",match:["vijaya dashami","dasara","dussehra"],title:"విజయదశమి పూజ",icon:"🏹",time:"ఉదయం 7 గంటలకు",samagri:"జమ్మి ఆకులు, పసుపు, కుంకుమ, పూలు",description:"చెడుపై మంచి గెలిచిన రోజు. జీవితంలోని అడ్డంకులు తొలగి విజయం రావాలని చేసే పూజ."},
{key:"deepavali",match:["deepavali","diwali","lakshmi puja"],title:"దీపావళి లక్ష్మీ పూజ",icon:"🪔",time:"సాయంత్రం 6 గంటలకు",samagri:"దీపాలు, నూనె, పసుపు, కుంకుమ, నాణేలు",description:"చీకటిపై వెలుగు గెలిచిన పండుగ. ఇంట్లో ఐశ్వర్యం, ఆనందం నిండాలని దీపాలు వెలిగించి లక్ష్మీ పూజ చేస్తారు."},
{key:"karthika",match:["karthika pournami","kartika purnima","karthika purnima"],title:"కార్తీక పౌర్ణమి దీపారాధన",icon:"🪔",time:"సాయంత్రం 6 గంటలకు",samagri:"దీపాలు, ఉసిరి, పూలు, నూనె",description:"కార్తీక మాసంలో అత్యంత పవిత్రమైన రోజు. దీపారాధనతో పాపాలు తొలగి పుణ్యం కలుగుతుందని నమ్మకం."},
{key:"vaikuntha",match:["vaikuntha ekadashi","mukoti ekadashi"],title:"వైకుంఠ ఏకాదశి పూజ",icon:"🛕",time:"ఉదయం 5 గంటలకు",samagri:"తులసి, పూలు, పండ్లు",description:"వైకుంఠ ద్వారం తెరుచుకునే పవిత్ర ఏకాదశి. విష్ణు దర్శనం, పూజతో మోక్ష ఫలం కలుగుతుందని భక్తుల విశ్వాసం."}
];
const HOMAM_COMMON = "పసుపు, కుంకుమ, గంధం, అక్షతలు, తమలపాకులు, వక్కలు, కొబ్బరికాయలు, పండ్లు, పూలు, నెయ్యి, సమిధలు, హోమ ద్రవ్యాలు, కర్పూరం, అగరబత్తీలు";
const HOMAM_TEMPLATES = [
["ganapathi","గణపతి హోమం","🐘","గరిక, ఉండ్రాళ్లు, మోదకాలు, "+HOMAM_COMMON,"విఘ్నాలు తొలగి కొత్త పనులు విజయవంతం అవ్వాలని చేసే హోమం."],
["navagraha","నవగ్రహ హోమం","🪐","నవధాన్యాలు, తొమ్మిది రంగుల వస్త్రాలు, "+HOMAM_COMMON,"గ్రహ దోషాలు తగ్గి జీవితంలో సమతుల్యత రావాలని చేసే హోమం."],
["mrityunjaya","మహా మృత్యుంజయ హోమం","🔱","బిల్వ పత్రాలు, రుద్రాక్షలు, పాలు, "+HOMAM_COMMON,"ఆరోగ్యం, ఆయుష్షు, భయ నివారణ కోసం శివునికి చేసే హోమం."],
["sudarshana","సుదర్శన హోమం","☸️","తులసి, చక్ర పత్రాలు, "+HOMAM_COMMON,"చెడు శక్తులు, అడ్డంకులు తొలగాలని విష్ణు చక్రానికి చేసే హోమం."],
["chandi","చండీ హోమం","🌺","ఎర్ర పూలు, నిమ్మకాయలు, గుమ్మడికాయ, "+HOMAM_COMMON,"శత్రు బాధలు, భయాలు తొలగి ధైర్యం రావాలని అమ్మవారికి చేసే హోమం."],
["lakshmi","మహాలక్ష్మీ హోమం","🪷","తామర పూలు, నాణేలు, శ్రీఫలం, "+HOMAM_COMMON,"ఐశ్వర్యం, సిరిసంపదలు ఇంట్లో నిలవాలని చేసే హోమం."],
["saraswati","సరస్వతి హోమం","📚","తెల్ల పూలు, పుస్తకాలు, పెన్నులు, "+HOMAM_COMMON,"విద్య, జ్ఞానం, ఏకాగ్రత పెరగాలని చేసే హోమం."],
["vasthu","వాస్తు హోమం","🏠","ఇటుకలు, మట్టి, నవధాన్యాలు, "+HOMAM_COMMON,"ఇంటి వాస్తు దోషాలు తగ్గి శాంతి నిలవాలని చేసే హోమం."],
["ayushya","ఆయుష్య హోమం","🌿","దూర్వా గడ్డి, పాలు, తేనె, "+HOMAM_COMMON,"పిల్లల ఆయుష్షు, ఆరోగ్యం కోసం చేసే హోమం."],
["dhanvantari","ధన్వంతరి హోమం","🙏","ఔషధ మూలికలు, పాలు, "+HOMAM_COMMON,"రోగాలు తగ్గి ఆరోగ్యం మెరుగుపడాలని చేసే హోమం."],
["kuber","కుబేర హోమం","🪙","నాణేలు, బియ్యం, తామర పూలు, "+HOMAM_COMMON,"ధనం నిలవాలని, అప్పులు తగ్గాలని చేసే హోమం."],
["durga","దుర్గా హోమం","🦁","ఎర్ర పూలు, నిమ్మకాయలు, "+HOMAM_COMMON,"రక్షణ, ధైర్యం, విజయం కోసం దుర్గమ్మకు చేసే హోమం."],
["kalabhairava","కాలభైరవ హోమం","🔥","నల్ల నువ్వులు, నల్ల వస్త్రం, "+HOMAM_COMMON,"భయాలు, చెడు ప్రభావాలు తొలగాలని చేసే హోమం."],
["hanuman-homam","హనుమాన్ హోమం","🙏","సింధూరం, తమలపాకులు, అరటిపండ్లు, "+HOMAM_COMMON,"బలం, ధైర్యం, రక్షణ కోసం ఆంజనేయునికి చేసే హోమం."],
["rama-homam","శ్రీరామ హోమం","🏹","తులసి, పానకం, వడపప్పు, "+HOMAM_COMMON,"ధర్మం, విజయం, కుటుంబ శాంతి కోసం చేసే హోమం."],
["krishna-homam","శ్రీకృష్ణ హోమం","🦚","వెన్న, తులసి, పాలు, "+HOMAM_COMMON,"ఆనందం, ప్రేమ, సంతాన భాగ్యం కోసం చేసే హోమం."],
["shiva-homam","శివ హోమం","🔱","బిల్వ పత్రాలు, విభూతి, పాలు, "+HOMAM_COMMON,"మనశ్శాంతి, కష్ట నివారణ కోసం శివునికి చేసే హోమం."],
["vishnu-homam","విష్ణు హోమం","🛕","తులసి, శంఖం, పసుపు వస్త్రం, "+HOMAM_COMMON,"రక్షణ, ఐశ్వర్యం, శాంతి కోసం విష్ణువుకు చేసే హోమం."],
["lalitha","లలితా హోమం","🌸","ఎర్ర పూలు, కుంకుమ, గాజులు, "+HOMAM_COMMON,"సౌభాగ్యం, ఐశ్వర్యం కోసం లలితా దేవికి చేసే హోమం."],
["bagalamukhi","బగళాముఖి హోమం","💛","పసుపు వస్త్రం, పసుపు పూలు, నిమ్మకాయలు, "+HOMAM_COMMON,"శత్రువుల మాటలు, అడ్డంకులు ఆగాలని చేసే హోమం."],
["pratyangira","ప్రత్యంగిరా హోమం","🔥","నల్ల నువ్వులు, ఎర్ర మిరపకాయలు, నిమ్మకాయలు, గుమ్మడికాయ, "+HOMAM_COMMON,"చెడు శక్తులు, దిష్టి, శత్రు బాధలు తొలగాలని అమ్మవారికి చేసే శక్తివంతమైన హోమం."],
["santana","సంతాన గోపాల హోమం","👶","వెన్న, పాలు, చిన్ని కృష్ణ విగ్రహం, "+HOMAM_COMMON,"సంతాన భాగ్యం కోసం చేసే హోమం."],
["vivaha","వివాహ హోమం","💍","మంగళసూత్రం, పసుపు, కుంకుమ, గాజులు, "+HOMAM_COMMON,"వివాహం త్వరగా కుదరాలని, దాంపత్యం బాగుండాలని చేసే హోమం."],
["grihapravesa","గృహప్రవేశ హోమం","🏡","కలశం, మామిడి ఆకులు, పాలు, "+HOMAM_COMMON,"కొత్త ఇంట్లో శాంతి, ఐశ్వర్యం నిలవాలని చేసే హోమం."]
];
const GRAHA_COMMON = "పసుపు, కుంకుమ, గంధం, అక్షతలు, తమలపాకులు, వక్కలు, కొబ్బరికాయ, పండ్లు, పూలు, దీపం, నూనె";
const GRAHA_TEMPLATES = [
["surya","సూర్య గ్రహ పూజ","☀️","గోధుమలు, ఎర్ర వస్త్రం, ఎర్ర పూలు, "+GRAHA_COMMON,"ఆరోగ్యం, గౌరవం, తండ్రి అనుగ్రహం కోసం ఆదివారం చేసే పూజ."],
["chandra","చంద్ర గ్రహ పూజ","🌙","బియ్యం, తెల్ల వస్త్రం, తెల్ల పూలు, పాలు, "+GRAHA_COMMON,"మనశ్శాంతి, తల్లి అనుగ్రహం కోసం సోమవారం చేసే పూజ."],
["kuja","కుజ గ్రహ పూజ","🔴","కందులు, ఎర్ర వస్త్రం, ఎర్ర పూలు, "+GRAHA_COMMON,"భూమి, ధైర్యం, కుజ దోష నివారణ కోసం మంగళవారం చేసే పూజ."],
["budha","బుధ గ్రహ పూజ","🟢","పెసలు, ఆకుపచ్చ వస్త్రం, "+GRAHA_COMMON,"బుద్ధి, వ్యాపారం, మాట తీరు కోసం బుధవారం చేసే పూజ."],
["guru","గురు గ్రహ పూజ","🟡","శనగలు, పసుపు వస్త్రం, పసుపు పూలు, "+GRAHA_COMMON,"జ్ఞానం, ధనం, సంతానం కోసం గురువారం చేసే పూజ."],
["shukra","శుక్ర గ్రహ పూజ","⚪","అలసందలు, తెల్ల వస్త్రం, తెల్ల పూలు, "+GRAHA_COMMON,"సుఖం, వాహనం, దాంపత్యం కోసం శుక్రవారం చేసే పూజ."],
["shani","శని గ్రహ పూజ","🪐","నువ్వులు, నల్ల వస్త్రం, నువ్వుల నూనె దీపం, "+GRAHA_COMMON,"శని దోషం, ఏలినాటి శని బాధలు తగ్గాలని శనివారం చేసే పూజ."],
["rahu","రాహు గ్రహ పూజ","🌑","మినుములు, నీలం వస్త్రం, "+GRAHA_COMMON,"రాహు దోషం, గందరగోళం తగ్గాలని చేసే పూజ."],
["ketu","కేతు గ్రహ పూజ","☄️","ఉలవలు, బహురంగ వస్త్రం, "+GRAHA_COMMON,"కేతు దోషం తగ్గి ఆధ్యాత్మిక శాంతి కోసం చేసే పూజ."]
];
async function ensureHomamGraha() {
    for (const [key,title,icon,samagri,description] of HOMAM_TEMPLATES) {
        let p = await Pooja.findOne({ festivalKey: "homam-" + key });
        if (!p) await new Pooja({ title, type: "homam", icon, price: 0,
            samagriPrice: 0, samagri, description, schedule: "once",
            festivalKey: "homam-" + key, autoYear: false, active: false }).save();
        else if (!p.samagri || !p.description) {
            if (!p.samagri) p.samagri = samagri;
            if (!p.description) p.description = description;
            await p.save();
        }
    }
    for (const [key,title,icon,samagri,description] of GRAHA_TEMPLATES) {
        let p = await Pooja.findOne({ festivalKey: "graha-" + key });
        if (!p) await new Pooja({ title, type: "graha", icon, price: 0,
            samagriPrice: 0, samagri, description, schedule: "weekly",
            festivalKey: "graha-" + key, autoYear: false, active: false }).save();
        else if (!p.samagri || !p.description) {
            if (!p.samagri) p.samagri = samagri;
            if (!p.description) p.description = description;
            await p.save();
        }
    }
}
let festivalCache = {};
async function festivalDates(year) {
    if (festivalCache[year]) return festivalCache[year];
    try {
        const url = "https://fatcalendar.com/api/v1/festivals?tradition=telugu&lang=en&year=" + year + "&lat=17.6868&lon=83.2185&tz=Asia/Kolkata";
        const r = await fetch(url);
        const raw = await r.json();
        const list = [];
        (function walk(x) {
            if (Array.isArray(x)) return x.forEach(walk);
            if (x && typeof x === "object") {
                const date = x.date || x.day || x.civilDate || "";
                const name = x.name || x.title || x.label || "";
                if (/^\d{4}-\d{2}-\d{2}$/.test(date) && name) list.push({ date, name: String(name).toLowerCase() });
                Object.values(x).forEach(walk);
            }
        })(raw);
        festivalCache[year] = list;
        return list;
    } catch (e) { console.log("Festivals error", e.message); return []; }
}
async function refreshSpecialPoojas() {
    for (const t of SPECIAL_TEMPLATES) {
        let p = await Pooja.findOne({ festivalKey: t.key });
        if (!p) p = await new Pooja({ title: t.title, type: "special", icon: t.icon, price: 0, time: t.time,
            description: t.description, samagri: t.samagri, festivalKey: t.key, autoYear: true, active: false }).save();
    }
    const today = istDate(), year = Number(today.slice(0, 4));
    const all = [...(await festivalDates(year)), ...(await festivalDates(year + 1))];
    const autos = await Pooja.find({ autoYear: true });
    for (const p of autos) {
        const t = SPECIAL_TEMPLATES.find(x => x.key === p.festivalKey);
        if (!t) continue;
        const found = all.filter(f => f.date >= today && t.match.some(m => f.name.includes(m)))
            .sort((a, b) => a.date.localeCompare(b.date))[0];
        if (found && (!p.dates.length || p.dates[0] !== found.date)) {
            p.dates = [found.date];
            await p.save();
        }
    }
}

app.get("/api/poojas", async (req, res) => {
    try {
        await refreshSpecialPoojas();
        await ensureHomamGraha();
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
        const { title, type, icon, days, price, samagriPrice, time, schedule, description, samagri, dakshina, dates, videoUrl } = req.body;
        if (!title || !price) {
            return res.status(400).json({ message: "Pooja peru, price ivvu mawa" });
        }
        const pooja = await new Pooja({
            title, type: type || "nithya", icon: icon || "🪔",
            days: Number(days || 1), price: Number(price),
            samagriPrice: Number(samagriPrice || 0), schedule: schedule || "daily",
            time: time || "", description: description || "",
            samagri: samagri || "", dakshina: dakshina || "",
            videoUrl: videoUrl || "",
            dates: Array.isArray(dates) ? dates : [], active: true
        }).save();
        res.json({ message: "Pooja add ayindi", pooja });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Pooja add error vachindi" });
    }
});

app.post("/api/admin/poojas/update", async (req, res) => {
    try {
        if (!process.env.ADMIN_PASSWORD || req.body.password !== process.env.ADMIN_PASSWORD) {
            return res.status(401).json({ message: "Admin password tappu" });
        }
        const b = req.body;
        if (!b.id || !b.title) return res.status(400).json({ message: "Pooja peru ivvu mawa" });
        const old = await Pooja.findById(b.id);
        const pooja = await Pooja.findByIdAndUpdate(b.id, {
            title: b.title, type: b.type || "nithya", icon: b.icon || "🪔",
            days: Number(b.days || 1), price: Number(b.price || 0),
            samagriPrice: Number(b.samagriPrice || 0), time: b.time || "",
            schedule: b.schedule || "daily",
            description: b.description || "", samagri: b.samagri || "",
            dakshina: b.dakshina || "", videoUrl: b.videoUrl || "",
            dates: old && old.autoYear ? old.dates : (Array.isArray(b.dates) ? b.dates : []),
            active: Number(b.price || 0) > 0
        }, { new: true });
        res.json({ message: "Pooja update ayindi", pooja });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Pooja update error vachindi" });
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
                        generationConfig: { maxOutputTokens: 8192, temperature: 0.7 }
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
        if (!pooja.price) return res.status(400).json({ message: "Ee pooja inka open kaledhu" });
        const user = await userFromToken(req.body.token);
        const withSamagri = !!(req.body.samagri || req.body.withSamagri);
                const count = (pooja.type === "nithya" || pooja.type === "graha") ? Math.max(1, Number(req.body.days || 1)) : 1;
        const amount = (pooja.price + (withSamagri ? (pooja.samagriPrice || 0) : 0)) * count;
        const booking = await new Booking({
            poojaId: String(pooja._id), puja: pooja.title,
            userEmail: user ? user.email : (req.body.email || ""),
                        days: count, schedule: req.body.schedule || pooja.schedule || "daily",
            withSamagri: withSamagri,
            samagriPrice: withSamagri ? (pooja.samagriPrice || 0) : 0,
            startDate: req.body.startDate || "", endDate: req.body.endDate || "",
            renewal: !!renewal, date, gotram: gotram || "", peru,
            nakshatram, family, phone, sankalpam, amount
        }).save();
        const auth = Buffer.from(process.env.RAZORPAY_KEY_ID + ":" + process.env.RAZORPAY_KEY_SECRET).toString("base64");
        const response = await fetch("https://api.razorpay.com/v1/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": "Basic " + auth },
            body: JSON.stringify({
                amount: Math.round(amount * 100),
                currency: "INR",
                receipt: "puja_" + booking._id,
                notes: { peru, phone, puja: pooja.title, days: String(count) }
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
        const expiryDate = booking && booking.endDate
            ? new Date(booking.endDate + "T00:00:00")
            : new Date(start);
        if (booking && booking.endDate) expiryDate.setDate(expiryDate.getDate() + 1);
        else expiryDate.setDate(expiryDate.getDate() + Number(booking ? booking.days || 1 : 1));
        await Booking.findByIdAndUpdate(bookingId, {
            status: "confirmed", paymentId: razorpay_payment_id, expiryDate
        });
        res.json({ message: "Payment confirmed", expiryDate });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Verify error vachindi" });
    }
});

app.post("/api/my-bookings", async (req, res) => {
    try {
        const user = await userFromToken(req.body.token);
        const email = user ? user.email : (req.body.email || "");
        const phone = String(req.body.phone || "").replace(/\D/g, "").slice(-10);
        if (!email && !phone) return res.status(401).json({ message: "Login cheyyandi" });
        const or = [];
        if (email) or.push({ userEmail: email });
        if (phone) or.push({ phone: phone });
        const bookings = await Booking.find({ $or: or }).sort({ createdAt: -1 }).limit(100).lean();
        for (const b of bookings) {
            const p = b.poojaId ? await Pooja.findById(b.poojaId).lean() : null;
            b.icon = p ? p.icon : "🪔";
            b.type = p ? p.type : "";
            b.time = p ? p.time : "";
            b.description = p ? p.description : "";
            b.samagri = p ? p.samagri : "";
            b.dakshina = p ? p.dakshina : "";
            b.videoUrl = (p && b.status === "confirmed") ? (p.videoUrl || "") : "";
        }
        res.json({ bookings });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "History load kaledhu" });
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
                        generationConfig: { maxOutputTokens: 8192, temperature: 0.7 }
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
                        generationConfig: { maxOutputTokens: 8192, temperature: 0.8 }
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
    try {
        const user = await userFromToken(req.body.token);
        const email = user ? user.email : (req.body.email || "");
        const phone = String(req.body.phone || "").replace(/\D/g, "").slice(-10);
        if (!email && !phone) return res.json({ message: "Login ledhu, save kaledhu" });
        await new UserHistory({
            userEmail: email, phone: phone, service: "sadhana",
            question: req.body.title || req.body.sadhana || req.body.name || "Sadhana Patham",
            reply: req.body.reply || req.body.task || "",
            date: String(req.body.day || req.body.date || "")
        }).save();
        res.json({ message: "Sadhana save ayindi" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Sadhana save kaledhu" });
    }
});

app.post("/api/my-history", async (req, res) => {
    try {
        const user = await userFromToken(req.body.token);
        if (!user) return res.status(401).json({ message: "Malli login cheyyi" });
        const bookings = await Booking.find({ userEmail: user.email }).sort({ createdAt: -1 }).limit(100);
        res.json({ name: user.name, email: user.email, bookings, chats: [], sadhanas: [] });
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
        const antharmitrudu = (await UserHistory.find({ service: { $in: ["chat","antharmitrudu","anthar"] } }).sort({ createdAt: -1 }).limit(100)).map(h => ({ _id:h._id, name:h.userEmail, phone:h.phone, message:h.question, reply:h.reply, createdAt:h.createdAt }));
const sadhana = (await UserHistory.find({ service: { $in: ["sadhana","sadhana-patham"] } }).sort({ createdAt: -1 }).limit(100)).map(h => ({ _id:h._id, name:h.userEmail, phone:h.phone, title:h.question, day:h.date, progress:0, createdAt:h.createdAt }));
const astrology = (await UserHistory.find({ service: { $in:["astrology"] } }).sort({ createdAt: -1 }).limit(100)).map(h => ({ _id:h._id, name:h.userEmail, phone:h.phone, title:h.question, day:h.date, progress:0, createdAt:h.createdAt }));
        const today = new Date(); today.setHours(0,0,0,0);
        const todayUsers = users.filter(u => u.createdAt >= today).length;
        const totalBookings = await Booking.countDocuments();
        const confirmedBookings = await Booking.countDocuments({ status: "confirmed" });
        const avgRating = feedbacks.length ? (feedbacks.reduce((s,f)=>s+f.rating,0)/feedbacks.length).toFixed(1) : 0;
        res.json({ count: users.length, users, feedbacks, bookings,antharmitrudu , sadhana ,astrology ,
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
        const models = { bookings: Booking, users: User, feedbacks: Feedback, poojas: Pooja, antharmitrudu: UserHistory, sadhana: UserHistory };
        const Model = models[req.body.type];
        if (!Model) return res.status(400).json({ message: "Type tappu" });
        if (req.body.id === "all" && req.body.type === "antharmitrudu") {
    await UserHistory.deleteMany({ service: { $in: ["chat","antharmitrudu","anthar"] } });
} else if (req.body.id === "all" && req.body.type === "sadhana") {
    await UserHistory.deleteMany({ service: { $in: ["sadhana","sadhana-patham"] } });
} else 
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
const historySchema = new mongoose.Schema({
    userEmail: { type: String, default: "" },
    phone: { type: String, default: "" },
    service: { type: String, default: "chat" },
    question: { type: String, default: "" },
    reply: { type: String, default: "" },
    date: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now }
});
const UserHistory = mongoose.model("UserHistory", historySchema);

app.post("/api/save-history", async (req, res) => {
    try {
        const user = await userFromToken(req.body.token);
        const email = user ? user.email : (req.body.email || "");
        const phone = String(req.body.phone || "").replace(/\D/g, "").slice(-10);
        if (!email && !phone) return res.json({ message: "Login ledhu, save kaledhu" });
        await new UserHistory({
            userEmail: email, phone: phone,
            service: req.body.service || "chat",
            question: req.body.question || "",
            reply: req.body.reply || "",
            date: req.body.date || ""
        }).save();
        res.json({ message: "History save ayindi" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "History save kaledhu" });
    }
});

app.post("/api/my-service-history", async (req, res) => {
    try {
        const user = await userFromToken(req.body.token);
        const email = user ? user.email : (req.body.email || "");
        const phone = String(req.body.phone || "").replace(/\D/g, "").slice(-10);
        if (!email && !phone) return res.status(401).json({ message: "Login cheyyandi" });
        const or = [];
        if (email) or.push({ userEmail: email });
        if (phone) or.push({ phone: phone });
        const items = await UserHistory.find({ $or: or, service: req.body.service || "chat" })
            .sort({ createdAt: -1 }).limit(100);
        res.json({ items });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "History load kaledhu" });
    }
});
// ---------- E-STORE ----------
const estoreSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    category: { type: String, default: "gems" },
    name: { type: String, default: "" },
    description: { type: String, default: "" },
    price: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    gst: { type: Number, default: 0 },
    image: { type: String, default: "" },
    images: { type: Object, default: {} },
    diamondPrices: { type: Object, default: {} },
    active: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
});
const EStoreProduct = mongoose.model("EStoreProduct", estoreSchema);

const ESTORE_DESC = {
"ruby":"కెంపు సూర్యుని రత్నం. ఆరోగ్యం, గౌరవం, ఆత్మవిశ్వాసం కోసం ధరిస్తారు.",
"emerald":"పచ్చ బుధుని రత్నం. బుద్ధి, వ్యాపారం, మాట తీరు కోసం ధరిస్తారు.",
"blue-sapphire":"నీలం శని రత్నం. కష్టాలు తగ్గి స్థిరత్వం, విజయం కోసం ధరిస్తారు.",
"yellow-sapphire":"పుష్యరాగం గురు రత్నం. జ్ఞానం, ధనం, వివాహం, సంతానం కోసం ధరిస్తారు.",
"pearl":"ముత్యం చంద్రుని రత్నం. మనశ్శాంతి, భావోద్వేగాల సమతుల్యత కోసం ధరిస్తారు.",
"red-coral":"పగడం కుజుని రత్నం. ధైర్యం, శక్తి, భూమి విషయాల కోసం ధరిస్తారు.",
"diamond":"వజ్రం శుక్రుని రత్నం. సుఖం, ఐశ్వర్యం, దాంపత్య సంతోషం కోసం ధరిస్తారు.",
"1-mukhi-rudraksha":"ఏక ముఖి రుద్రాక్ష శివ స్వరూపం. మనశ్శాంతి, ఏకాగ్రత, ఆధ్యాత్మిక ఎదుగుదల కోసం ధరిస్తారు.",
"2-mukhi-rudraksha":"ద్వి ముఖి రుద్రాక్ష శివ-పార్వతుల స్వరూపం. దాంపత్య అనుబంధం, కుటుంబ శాంతి కోసం ధరిస్తారు.",
"3-mukhi-rudraksha":"త్రి ముఖి రుద్రాక్ష అగ్ని స్వరూపం. ఆత్మవిశ్వాసం పెరగడానికి, గత బాధలు తగ్గడానికి ధరిస్తారు.",
"4-mukhi-rudraksha":"చతుర్ముఖి రుద్రాక్ష బ్రహ్మ స్వరూపం. విద్య, జ్ఞాపకశక్తి, మాట తీరు కోసం ధరిస్తారు.",
"5-mukhi-rudraksha":"పంచముఖి రుద్రాక్ష కాలాగ్ని రుద్ర స్వరూపం. ఆరోగ్యం, మనశ్శాంతి కోసం అందరూ ధరించవచ్చు.",
"6-mukhi-rudraksha":"షణ్ముఖి రుద్రాక్ష కార్తికేయ స్వరూపం. ధైర్యం, ఏకాగ్రత, విజయం కోసం ధరిస్తారు.",
"7-mukhi-rudraksha":"సప్తముఖి రుద్రాక్ష మహాలక్ష్మి స్వరూపం. ఐశ్వర్యం, అప్పుల బాధలు తగ్గడానికి ధరిస్తారు.",
"8-mukhi-rudraksha":"అష్టముఖి రుద్రాక్ష వినాయక స్వరూపం. విఘ్నాలు తొలగి పనులు సాఫీగా జరగడానికి ధరిస్తారు.",
"9-mukhi-rudraksha":"నవముఖి రుద్రాక్ష దుర్గా దేవి స్వరూపం. భయాలు తొలగి ధైర్యం, రక్షణ కోసం ధరిస్తారు.",
"10-mukhi-rudraksha":"దశముఖి రుద్రాక్ష విష్ణు స్వరూపం. చెడు ప్రభావాలు, దిష్టి తొలగడానికి ధరిస్తారు.",
"11-mukhi-rudraksha":"ఏకాదశ ముఖి రుద్రాక్ష హనుమంతుని స్వరూపం. బలం, ధైర్యం, రక్షణ కోసం ధరిస్తారు.",
"12-mukhi-rudraksha":"ద్వాదశ ముఖి రుద్రాక్ష సూర్య స్వరూపం. గౌరవం, ఆత్మవిశ్వాసం, నాయకత్వం కోసం ధరిస్తారు.",
"13-mukhi-rudraksha":"త్రయోదశ ముఖి రుద్రాక్ష ఇంద్రుని స్వరూపం. ఆకర్షణ, విజయం, కోరికలు నెరవేరడానికి ధరిస్తారు.",
"14-mukhi-rudraksha":"చతుర్దశ ముఖి రుద్రాక్ష మహా శివ స్వరూపం. సరైన నిర్ణయాలు, రక్షణ కోసం ధరిస్తారు.",
"15-mukhi-rudraksha":"పంచదశ ముఖి రుద్రాక్ష పశుపతి స్వరూపం. మనశ్శాంతి, కుటుంబ సంతోషం కోసం ధరిస్తారు.",
"16-mukhi-rudraksha":"షోడశ ముఖి రుద్రాక్ష జయ స్వరూపం. విజయం, రక్షణ, ధైర్యం కోసం ధరిస్తారు.",
"17-mukhi-rudraksha":"సప్తదశ ముఖి రుద్రాక్ష విశ్వకర్మ స్వరూపం. వ్యాపారం, పనిలో ఎదుగుదల కోసం ధరిస్తారు.",
"18-mukhi-rudraksha":"అష్టాదశ ముఖి రుద్రాక్ష భూదేవి స్వరూపం. స్థిరత్వం, భూమి, ఇంటి శాంతి కోసం ధరిస్తారు.",
"gauri-shankar-rudraksha":"గౌరీ శంకర రుద్రాక్ష శివ-పార్వతుల ఐక్యత. దాంపత్య సంతోషం, కుటుంబ అనుబంధం కోసం ధరిస్తారు.",
"ganesh-rudraksha":"గణేశ రుద్రాక్ష విఘ్నేశ్వరుని స్వరూపం. అడ్డంకులు తొలగి కొత్త పనులు విజయవంతం అవ్వడానికి ధరిస్తారు.",
"rudraksha-mala":"రుద్రాక్ష మాల జపం, ధ్యానం కోసం. మనసు ప్రశాంతంగా ఉండడానికి ధరిస్తారు.",
"sri-yantra":"శ్రీ యంత్రం లక్ష్మీ దేవి స్వరూపం. ఐశ్వర్యం, శాంతి, ఇంటి సమృద్ధి కోసం పూజిస్తారు.",
"kuber-yantra":"కుబేర యంత్రం ధనం నిలవడానికి, అప్పులు తగ్గడానికి పూజిస్తారు.",
"navagraha-yantra":"నవగ్రహ యంత్రం తొమ్మిది గ్రహాల దోషాలు తగ్గి సమతుల్యత కోసం పూజిస్తారు.",
"maha-mrityunjaya-yantra":"మహా మృత్యుంజయ యంత్రం ఆరోగ్యం, ఆయుష్షు, భయ నివారణ కోసం పూజిస్తారు.",
"baglamukhi-yantra":"బగళాముఖి యంత్రం శత్రు బాధలు, అడ్డంకులు తొలగడానికి పూజిస్తారు.",
"kali-yantra":"కాళీ యంత్రం చెడు శక్తులు తొలగి రక్షణ, ధైర్యం కోసం పూజిస్తారు.",
"durga-yantra":"దుర్గా యంత్రం రక్షణ, ధైర్యం, విజయం కోసం పూజిస్తారు.",
"lakshmi-yantra":"లక్ష్మీ యంత్రం ఐశ్వర్యం, సిరిసంపదలు ఇంట్లో నిలవడానికి పూజిస్తారు.",
"saraswati-yantra":"సరస్వతి యంత్రం విద్య, జ్ఞానం, ఏకాగ్రత కోసం పూజిస్తారు.",
"ganesh-yantra":"గణేశ యంత్రం విఘ్నాలు తొలగి పనులు విజయవంతం అవ్వడానికి పూజిస్తారు.",
"hanuman-yantra":"హనుమాన్ యంత్రం బలం, ధైర్యం, రక్షణ కోసం పూజిస్తారు.",
"vastu-yantra":"వాస్తు యంత్రం ఇంటి వాస్తు దోషాలు తగ్గి శాంతి కోసం ఉంచుతారు.",
"shani-yantra":"శని యంత్రం శని దోషం, ఏలినాటి శని బాధలు తగ్గడానికి పూజిస్తారు.",
"rahu-yantra":"రాహు యంత్రం రాహు దోషం, గందరగోళం తగ్గడానికి పూజిస్తారు.",
"ketu-yantra":"కేతు యంత్రం కేతు దోషం తగ్గి ఆధ్యాత్మిక శాంతి కోసం పూజిస్తారు.",
"surya-yantra":"సూర్య యంత్రం ఆరోగ్యం, గౌరవం, ఆత్మవిశ్వాసం కోసం పూజిస్తారు.",
"chandra-yantra":"చంద్ర యంత్రం మనశ్శాంతి, భావోద్వేగాల సమతుల్యత కోసం పూజిస్తారు.",
"mangal-yantra":"మంగళ యంత్రం ధైర్యం, భూమి, కుజ దోష నివారణ కోసం పూజిస్తారు.",
"budha-yantra":"బుధ యంత్రం బుద్ధి, వ్యాపారం, విద్య కోసం పూజిస్తారు.",
"guru-yantra":"గురు యంత్రం జ్ఞానం, ధనం, గురు అనుగ్రహం కోసం పూజిస్తారు.",
"shukra-yantra":"శుక్ర యంత్రం సుఖం, ఐశ్వర్యం, దాంపత్యం కోసం పూజిస్తారు.",
"hanuman-dollar":"హనుమంతుని డాలర్ బలం, ధైర్యం, రక్షణ కోసం ధరిస్తారు.",
"venkateswara-dollar":"వేంకటేశ్వరుని డాలర్ ఐశ్వర్యం, కష్టాల నివారణ కోసం ధరిస్తారు.",
"lakshmi-dollar":"లక్ష్మీ దేవి డాలర్ ధనం, సిరిసంపదలు కోసం ధరిస్తారు.",
"ganesh-dollar":"వినాయకుని డాలర్ విఘ్నాలు తొలగి విజయం కోసం ధరిస్తారు.",
"durga-dollar":"దుర్గమ్మ డాలర్ రక్షణ, ధైర్యం కోసం ధరిస్తారు.",
"shiva-dollar":"శివుని డాలర్ మనశ్శాంతి, కష్ట నివారణ కోసం ధరిస్తారు.",
"krishna-dollar":"కృష్ణుని డాలర్ ఆనందం, ప్రేమ, రక్షణ కోసం ధరిస్తారు.",
"rama-dollar":"శ్రీరాముని డాలర్ ధర్మం, విజయం, కుటుంబ శాంతి కోసం ధరిస్తారు.",
"sai-baba-dollar":"సాయి బాబా డాలర్ శ్రద్ధ, ఓర్పు, మనశ్శాంతి కోసం ధరిస్తారు.",
"ayyappa-dollar":"అయ్యప్ప డాలర్ రక్షణ, క్రమశిక్షణ, భక్తి కోసం ధరిస్తారు.",
"murugan-dollar":"మురుగన్ డాలర్ ధైర్యం, విజయం, రక్షణ కోసం ధరిస్తారు.",
"navagraha-dollar":"నవగ్రహ డాలర్ గ్రహ దోషాలు తగ్గి సమతుల్యత కోసం ధరిస్తారు."
};

async function ensureEStore() {
    const items = [];
    [["ruby","Ruby (కెంపు)"],["emerald","Emerald (పచ్చ)"],
     ["blue-sapphire","Blue Sapphire (నీలం)"],["yellow-sapphire","Yellow Sapphire (పుష్యరాగం)"],
     ["pearl","Pearl (ముత్యం)"],["red-coral","Red Coral (పగడం)"],
     ["diamond","Diamond (వజ్రం)"]]
    .forEach(([key,name]) => items.push([key,"gems",name]));
    for (let i = 1; i <= 18; i++) {
        items.push([i + "-mukhi-rudraksha", "rudraksha", i + " Mukhi Rudraksha"]);
    }
    items.push(
        ["gauri-shankar-rudraksha","rudraksha","Gauri Shankar Rudraksha"],
        ["ganesh-rudraksha","rudraksha","Ganesh Rudraksha"],
        ["rudraksha-mala","rudraksha","Rudraksha Mala"]
    );
    ["Sri Yantra","Kuber Yantra","Navagraha Yantra","Maha Mrityunjaya Yantra",
     "Baglamukhi Yantra","Kali Yantra","Durga Yantra","Lakshmi Yantra",
     "Saraswati Yantra","Ganesh Yantra","Hanuman Yantra","Vastu Yantra",
     "Shani Yantra","Rahu Yantra","Ketu Yantra","Surya Yantra","Chandra Yantra",
     "Mangal Yantra","Budha Yantra","Guru Yantra","Shukra Yantra"]
    .forEach(name => items.push([name.toLowerCase().replace(/[^a-z0-9]+/g,"-"), "yantra", name]));
    ["Hanuman Dollar","Venkateswara Dollar","Lakshmi Dollar","Ganesh Dollar",
     "Durga Dollar","Shiva Dollar","Krishna Dollar","Rama Dollar",
     "Sai Baba Dollar","Ayyappa Dollar","Murugan Dollar","Navagraha Dollar"]
    .forEach(name => items.push([name.toLowerCase().replace(/[^a-z0-9]+/g,"-"), "dollar", name]));

    for (const [key,category,name] of items) {
        const old = await EStoreProduct.findOne({ key });
        if (!old) {
            await new EStoreProduct({
                key, category, name, description:ESTORE_DESC[key]||"",
                price:0, discount:0, gst:0, image:"",
                images: category==="gems" ? {1:"",2:"",3:"",4:"",5:""} : {},
                diamondPrices: key==="diamond" ? {"0.10":"","0.25":"","0.50":"","1":"","2":"","3":"","5":""} : {}
            }).save();
        } else if (!old.description && ESTORE_DESC[key]) {
            old.description = ESTORE_DESC[key];
            await old.save();
        }
    }
    await EStoreProduct.deleteMany({
        key: { $in: ["19-mukhi-rudraksha","20-mukhi-rudraksha","21-mukhi-rudraksha"] }
    });
}

app.get("/api/estore", async (req, res) => {
    try {
        await ensureEStore();
        const products = await EStoreProduct.find({ active:true }).sort({ createdAt:1 });
        res.json({ gradePrices:{1:5000,2:4000,3:3000,4:2000,5:1000}, products });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message:"E-Store load kaledhu" });
    }
});

app.post("/api/admin/estore", async (req, res) => {
    try {
        if (!process.env.ADMIN_PASSWORD || req.body.password !== process.env.ADMIN_PASSWORD) {
            return res.status(401).json({ message:"Admin password tappu" });
        }
        const b = req.body;
        if (!b.key || !b.name) return res.status(400).json({ message:"Product peru ivvu mawa" });
        const product = await EStoreProduct.findOneAndUpdate(
            { key:b.key },
            { key:b.key, category:b.category||"gems", name:b.name,
              description:b.description||"", price:Number(b.price||0),
              discount:Number(b.discount||0), gst:Number(b.gst||0),
              image:b.image||"", images:b.images||{},
              diamondPrices:b.diamondPrices||{}, active:b.active!==false },
            { upsert:true, new:true }
        );
        res.json({ message:"E-Store product save ayindi", product });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message:"E-Store save error vachindi" });
    }
});

app.post("/api/admin/estore/delete", async (req, res) => {
    try {
        if (!process.env.ADMIN_PASSWORD || req.body.password !== process.env.ADMIN_PASSWORD) {
            return res.status(401).json({ message:"Admin password tappu" });
        }
        await EStoreProduct.findOneAndDelete({ key:req.body.key });
        res.json({ message:"Delete ayindi" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message:"Delete error vachindi" });
    }
});
// ---------- E-STORE END ----------
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`ANTARYAMI Server running at http://localhost:${PORT}`);
});