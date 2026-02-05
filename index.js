const express = require('express');
const axios = require('axios');
const https = require('https');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Povolit CORS, aby se Lovable mohlo připojit
app.use(cors());
app.use(express.json());

// TOTO JE TO HLAVNÍ: Konfigurace, která dovolí starší TLS
const httpsAgent = new https.Agent({
  minVersion: 'TLSv1', // Povolíme starší verzi TLS
  ciphers: 'DEFAULT@SECLEVEL=1' // Snížíme bezpečnostní level pro OpenSSL 3
});

app.use('/api', async (req, res) => {
  try {
    // 1. Zjistíme, kam chceme volat (cílová URL)
    // Očekáváme, že Lovable pošle parametr ?url=...
    const targetUrl = req.query.url;

    if (!targetUrl) {
      return res.status(400).json({ error: 'Chybí parametr url' });
    }

    console.log(`Přeposílám požadavek na: ${targetUrl}`);

    // 2. Přeposlání požadavku na GPS Dozor
    const response = await axios({
      method: req.method,
      url: targetUrl,
      headers: {
        // Předáme autorizaci, kterou poslalo Lovable
        'Authorization': req.headers['authorization'],
        'Content-Type': 'application/json',
        // User-Agent, aby nás firewall nezablokoval
        'User-Agent': 'NodeJS Proxy/1.0'
      },
      data: req.body, // Pokud posíláme data (POST/PUT)
      httpsAgent: httpsAgent // ZDE APLIKUJEME FIX NA SSL
    });

    // 3. Vrátíme odpověď zpátky do Lovable
    res.status(response.status).json(response.data);

  } catch (error) {
    console.error('Chyba proxy:', error.message);
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.listen(PORT, () => {
  console.log(`Proxy server běží na portu ${PORT}`);
});
