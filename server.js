const express = require('express')
const session = require('express-session');
const app = express()
const bodyParser = require('body-parser');
app.use(bodyParser.urlencoded({ extended: false }));

app.use(session({
    secret: 'gfg-key',
    resave: false,
    saveUninitialized: false
}));

app.set('view engine', 'ejs')

const accounts = {
    "voter@email.com":     { password: "voter1234",     role: "voter", voted: false },
    "candidate@email.com": { password: "candidate1234", role: "candidate" },
    "admin@email.com":     { password: "admin1234",     role: "admin" }
}


app.get('/', (req, res) => {
    res.render("index", { warningtoast: '' })
})

app.post('/', (req, res) => {
    const email = req.body.email;
    const password = req.body.password;
    const account = accounts[email];
      
    if (!account) {
        return res.render("index", { warningtoast: 'Account does not exist.' })
    }

    if (account.password !== password) {
        return res.render("index", { warningtoast: 'Incorrect password, please contact an admin to reset your password.'})
    }

    req.session.email = email 
    res.redirect('/dashboard')
})

app.get("/dashboard", (req, res) => {
    const account = accounts[req.session.email]
    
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

app.listen(3000) 
