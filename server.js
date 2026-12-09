const express = require('express');
const session = require('express-session');

const app = express();
app.use(express.json());
app.use(express.static('public'));

app.use(session({
    secret: 'clave-secreta-sistema-keys-2026',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 3600000 }
}));

const validKeys = new Map();

// ==========================================
// PON TUS PROPIAS KEYS AQUÍ (UNA POR LÍNEA)
// ==========================================
let MIS_KEYS = [
    "SENSIP625",
    "SENSIP647",
    "SENSIP766",
    "SENSIP487",
    "SENSIP858",
    "SENSIP021",
    "SENSIP654",
    "SENSIP192",
    "SENSIP563",
    "SENSIP448",
    "SENSIP852",
    "SENSIP645",
    "SENSIP470",
    "SENSIP383",
    "SENSIP724",
    "SENSIP718",
    "SENSIP036",
    "SENSIP272",
    "SENSIP085",
    "SENSIP117",
    "SENSIP531",
    "SENSIP526",
    "SENSIP436",
    "SENSIP006",
    "SENSIP289",
    "SENSIP326",
    "SENSIP847",
    "SENSIP493",
    "SENSIP123",
    "SENSIP617",
    "SENSIP551",
    "SENSIP859",
    "SENSIP210",
    "SENSIP107",
    "SENSIP401",
    "SENSIP303",
    "SENSIP578",
    "SENSIP000",
    "SENSIP542",
    "SENSIP789",
    "SENSIP999",
    "SENSIP279",
    "SENSIP196",
    "SENSIP321",
    "SENSIP237",
    "SENSIP784",
    "SENSIP708",
    "SENSIP017",
    "SENSIP998",
    "SENSIP396",
    "SENSIP478"
];

// ENLACES DE WORK.INK:
const AD_LINKS = {
    1: "https://work.ink/3e3E/paso-1key",
    2: "https://work.ink/3e3E/paso-2-key",
    3: "https://work.ink/3e3E/paso-3key",
    4: "https://work.ink/3e3E/paso-4key"
};

const MIN_TIME_MS = 10000;

app.get('/api/status', (req, res) => {
    if (!req.session.step) req.session.step = 1;
    res.json({
        step: req.session.step,
        totalSteps: Object.keys(AD_LINKS).length,
        key: req.session.generatedKey || null
    });
});

app.post('/api/start-step', (req, res) => {
    const currentStep = req.session.step || 1;
    if (!AD_LINKS[currentStep]) return res.status(400).json({ error: 'Paso inválido' });
    req.session.stepStartedAt = Date.now();
    res.json({ url: AD_LINKS[currentStep] });
});

app.get('/verificar', (req, res) => {
    const now = Date.now();
    const startedAt = req.session.stepStartedAt;

    if (!startedAt || (now - startedAt) < MIN_TIME_MS) {
        return res.send(`
            <body style="background:#0b0f19;color:#fff;font-family:sans-serif;text-align:center;padding-top:50px;">
                <h2>⚠️ Acceso denegado</h2>
                <p>Debes completar el anuncio correctamente.</p>
                <a href="/" style="color:#38bdf8;">Volver al inicio</a>
            </body>
        `);
    }

    req.session.stepStartedAt = null;
    const totalSteps = Object.keys(AD_LINKS).length;

    if (req.session.step < totalSteps) {
        req.session.step += 1;
    } else {
        let finalKey;
        if (MIS_KEYS.length > 0) {
            // Saca la primera key de la lista y la elimina para no repetirla
            finalKey = MIS_KEYS.shift();
            validKeys.set(finalKey, {
                createdAt: now,
                expiresAt: now + (24 * 60 * 60 * 1000)
            });
        } else {
            finalKey = "SIN-STOCK-VUELVE-PRONTO";
        }
        req.session.generatedKey = finalKey;
    }
    res.redirect('/');
});

app.get('/api/validate', (req, res) => {
    const key = req.query.key;
    if (!key) return res.json({ valid: false });
    const record = validKeys.get(key.trim());
    if (!record || Date.now() > record.expiresAt) {
        return res.json({ valid: false });
    }
    res.json({ valid: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));
