const express = require('express');
const session = require('express-session');
const crypto = require('crypto');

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

// PEGA TUS DOS ENLACES DE WORK.INK AQUÍ:
const AD_LINKS = {
        1: "https://work.ink/3e3E/paso-1-key",
    2: "https://work.ink/3e3E/paso-2-key",
    3: "https://work.ink/3e3E/paso-3-key",
    4: "https://work.ink/3e3E/paso-4-key"
  
     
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
    if (!AD_LINKS[currentStep]) return res.status(400).json({ error: "Paso inválido" });
    req.session.stepStartedAt = Date.now();
    res.json({ url: AD_LINKS[currentStep] });
});

app.get('/verificar', (req, res) => {
    const now = Date.now();
    const startedAt = req.session.stepStartedAt;

    if (!startedAt || (now - startedAt) < MIN_TIME_MS) {
        return res.send(`
            <body style="background:#0b0f19;color:#ef4444;font-family:sans-serif;text-align:center;padding-top:50px;">
                <h2>⚠️ Acceso denegado</h2>
                <p>Debes completar el anuncio correctamente sin saltarlo.</p>
                <a href="/" style="color:#38bdf8;">Volver a intentar</a>
            </body>
        `);
    }

    req.session.stepStartedAt = null;
    const totalSteps = Object.keys(AD_LINKS).length;

    if (req.session.step < totalSteps) {
        req.session.step += 1;
    } else {
        const rawKey = crypto.randomBytes(6).toString('hex').toUpperCase();
        const finalKey = `KEY-${rawKey.slice(0,4)}-${rawKey.slice(4,8)}-${rawKey.slice(8,12)}`;
        req.session.generatedKey = finalKey;
        validKeys.set(finalKey, {
            createdAt: now,
            expiresAt: now + (24 * 60 * 60 * 1000)
        });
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
        
