const express = require('express')
const session = require('express-session');
const mongoose = require('mongoose')
const { MongoStore } = require('connect-mongo')
const dotenv = require('dotenv')
const bodyParser = require('body-parser');

const app = express()
dotenv.config();
app.use(bodyParser.urlencoded({ extended: false }));

const PORT = process.env.PORT
const MONGOURL = process.env.MONGO_URL
const SECRET = process.env.SESSION_SECRET

app.use(session({
    secret: SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: MONGOURL })
}));

app.set('view engine', 'ejs')

mongoose.connect(MONGOURL).then(()=>{
    console.log("Database was connected successfully.")
})

const accountSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['voter', 'candidate', 'admin'], required: true },
    voted: { type: Boolean, default: false }
})

const Account = mongoose.model('Account', accountSchema, 'users')

app.get('/', (req, res) => {
    res.render("index", { warningtoast: '' })
})

app.post('/', async (req, res) => {
    const email = req.body.email;
    const password = req.body.password;
    const account = await Account.findOne({ email })

    if (!account) {
        return res.render("index", { warningtoast: 'Account does not exist.' })
    }

    if (account.password !== password) {
        return res.render("index", { warningtoast: 'Incorrect password, please contact an admin to reset your password.'})
    }

    req.session.email = email 
    res.redirect('/dashboard')
})

app.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error(err);
            res.status(500).send('Error logging out');
        } else {
            res.redirect('/')
        }
    });
});

app.post('/signup', (req, res) => {
    res.send("Sign Up")
})

app.get("/dashboard", async (req, res) => {
    const account = await Account.findOne({ email: req.session.email })
    
    if (!account) {
        return res.redirect('/')
    }

    if (account.role == "voter") {
        if (!account.voted) { 
            return res.render("voterDashboard", { votingStatus: 'You have not voted yet.'})
        }
        res.render("voterDashboard", { votingStatus: 'You have already voted!'})
    }

    if (account.role == "candidate") {
        res.render("candidateDashboard")
    }

    if (account.role == "admin") {
        res.render("adminDashboard")
    }
})

app.get("/dashboard/vote", (req, res) => {
    res.send("Vote")
})

app.listen(PORT || 3000) 
