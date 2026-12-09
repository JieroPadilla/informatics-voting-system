const express = require('express')
const session = require('express-session');
const mongoose = require('mongoose')
const { MongoStore } = require('connect-mongo')
const dotenv = require('dotenv')
const bodyParser = require('body-parser');

const app = express()
dotenv.config();
app.use(bodyParser.json());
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

var path = require('path');
app.use(express.static(path.resolve('./public')));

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

app.get("/signup", (req, res) => {
    return res.render("signUp", { warningtoast: '' })
})

app.post('/signup', async (req, res) => {
    const email = req.body.email;
    const pass = req.body.password;
    const passConfirm = req.body.passwordConfirm;

    if (!email || !pass) {
        return res.render("signUp", { warningtoast: 'Please fill in the form.' })
    }

    if (pass !== passConfirm) {
        return res.render("signUp", { warningtoast: 'Passwords do not match, please try again.' })
    }

    try {
        await Account.create({ email: email, password: pass, role: 'voter' })
        return res.render("signUpSuccess")
    } catch (err) {
        if (err.code === 11000) {
            return res.render("signUp", { warningtoast: 'An account with this email already exists.' })
        }
        console.error(err)
        return res.render("signUp", { warningtoast: 'Something went wrong, please try again.' })
    }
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
        return res.render("voterDashboard", { votingStatus: 'You have already voted!'})
    }

    if (account.role == "candidate") {
        return res.render("candidateDashboard")
    }

    if (account.role == "admin") {
        return res.render("adminDashboard")
    }
})

app.get("/dashboard/vote", (req, res) => {
    res.send("Vote")
})

app.listen(PORT || 3000) 
