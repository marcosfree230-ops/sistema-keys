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

const GITHUB_OWNER = 'marcosfree230-ops';
const GITHUB_REPO = 'sistema-keys';
const KEYS_FILE = 'keys.json';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

const validKeys = new Map();

const AD_LINKS = {
    1: "https://work.ink/3e3E/paso-1key",
    2: "https://work.ink/3e3E/paso-2-key",
    3: "https://work.ink/3e3E/paso-3key",
    4: "https://work.ink/3e3E/paso-4key"
};

const MIN_TIME_MS = 10000;

async function consumirKeyDeGitHub() {
    const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${KEYS_FILE}`;
    const headers = {
        'Authorization': `Bearer ${GITHUB_TOKEN}`,
        'Accept': 'application/vnd.github+json',
        'User-Agent': 'sistema-keys-app'
    };

    const resGet = await fetch(url, { headers });
    if (!resGet.ok) throw new Error('No se pudo leer keys.json');
    const data = await resGet.json();

    const contenidoTexto = Buffer.from(data.content, 'base64').toString('utf8');
    let listaKeys = JSON.parse(contenidoTexto);

    if (!Array.isArray(listaKeys) || listaKeys.length === 0) {
        return null;
    }

    const keyEntregada = listaKeys.shift();
    const nuevoContenidoBase64 = Buffer.from(JSON.stringify(listaKeys, null, 2)).toString('base64');

    const resPut = await fetch(url, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            message: `Key entregada: ${keyEntregada}`,
            content: nuevoContenidoBase64,
            sha: data.sha
        })
    });

    if (!resPut.ok) throw new Error('No se pudo actualizar keys.json');
    return keyEntregada;
}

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

app.get('/verificar', async (req, res) => {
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
        if (!req.session.generatedKey) {
            try {
                const keyObtenida = await consumirKeyDeGitHub();
                if (keyObtenida) {
                    req.session.generatedKey = keyObtenida;
                    validKeys.set(keyObtenida, {
                        createdAt: now,
                        expiresAt: now + (24 * 60 * 60 * 1000)
                    });
                } else {
                    req.session.generatedKey = "SIN-STOCK-VUELVE-PRONTO";
                }
            } catch (err) {
                console.error(err);
                req.session.generatedKey = "ERROR-INTENTA-DE-NUEVO";
            }
        }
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
