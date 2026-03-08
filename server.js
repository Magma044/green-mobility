const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();

app.set('view engine', 'pug');
app.use(express.urlencoded({extended: true}));
app.use(express.static('css'));

const DATABASE = path.join(__dirname, "dati", "abbonamenti.json");

const getAbbonamenti = () => {
    if (!fs.existsSync(DATABASE)) return [];
    return JSON.parse(fs.readFileSync(DATABASE, 'utf-8'));
};

const aggiungiAbbonamento = (abb) => {
    const listaAbbonamenti = getAbbonamenti();
    listaAbbonamenti.push(abb);
    fs.writeFileSync(DATABASE, JSON.stringify(listaAbbonamenti, null, 2));
}

app.get('/', (req,res) => {
    res.render('index');
});

app.post('/sottoscrivi', (req,res) => {
    const {nome, cognome, dataNascita, tipo, zona, isStudente, privacy} = req.body;

    const regexNome = /^[A-Za-z]{2,}$/
    if(!regexNome.test(nome) || !regexNome.test(cognome)){
        return res.status(400).send("Nome o cognome non validi");
    }
    if(!privacy){
        return res.status(400).send("Privacy non accettata");
    }

    const prezzi = {mensile: 40, trimestrale: 100, annuale: 350};
    let prezzo = prezzi[tipo];

    if(zona === 'Extra-Urbana') prezzo = prezzo * 1.20;
    if(isStudente) prezzo = prezzo * 0.75;

    const nuovoAbbonamento = {
        id: uuidv4(),
        nome, cognome, dataNascita, tipo, zona, studente: !!isStudente, prezzo, dataAbbonamento: new Date()
    };
    aggiungiAbbonamento(nuovoAbbonamento);
    res.redirect(`/abbonamento/${nuovoAbbonamento.id}`);
});

app.get('/abbonamento/:id', (req,res) => {
    const abbonamenti = getAbbonamenti();
    const utente = abbonamenti.find(a => a.id === req.params.id);

    if(!utente) return res.status(400).send('Abbonamento non trovato');

    const dataOggi = new Date();
    const dataNascita = new Date(utente.dataNascita);
    let eta = dataOggi.getFullYear() - dataNascita.getFullYear();
    const mese = dataOggi.getMonth() - dataNascita.getMonth();
    if(mese < 0 || (mese === 0 && dataOggi.getDate() < dataNascita.getDate())) eta--;

    const isCompleanno = dataOggi.getDate() === dataNascita.getDate() && dataOggi.getMonth() === dataNascita.getMonth();

    res.render('riepilogo', {utente, eta, isCompleanno});
});

app.get('/dashboard', (req,res) => {
    const abbonamenti = getAbbonamenti();
    const totale = abbonamenti.length;

    if(totale === 0) return res.send("Nessun abbonamento disponibile");
    const urbani = abbonamenti.filter(a => a.zona === "Urbana").length;
    const extraurbani = totale - urbani;

    res.render('dashboard', {
        totaleAbbonamenti: totale,
        percentualeUrbani: ((urbani/totale) * 100).toFixed(1),
        percentualeExtraurbani: ((extraurbani/totale) * 100).toFixed(1),
    });
});

app.listen(3000, () => console.log('Server in ascolto su http://localhost:3000'));
