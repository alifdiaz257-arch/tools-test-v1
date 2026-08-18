// api/auth.js
export default async function handler(req, res) {
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    // Handle OPTIONS preflight
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    // Ambil code dari query parameter
    const { code } = req.query;

    if (!code) {
        return res.status(400).json({ 
            error: 'Code tidak ditemukan',
            message: 'Parameter "code" diperlukan untuk OAuth'
        });
    }

    // Ambil Client ID & Secret dari environment variables
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        return res.status(500).json({ 
            error: 'Konfigurasi server error',
            message: 'Client ID atau Client Secret tidak ditemukan'
        });
    }

    try {
        // Tukar code dengan access token
        const response = await fetch('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                client_id: clientId,
                client_secret: clientSecret,
                code: code,
                redirect_uri: process.env.REDIRECT_URI || 'https://tools-test-v1.vercel.app/api/auth'
            })
        });

        const data = await response.json();

        if (data.access_token) {
            return res.status(200).json({ 
                token: data.access_token,
                scope: data.scope,
                token_type: data.token_type
            });
        } else {
            return res.status(400).json({ 
                error: 'Gagal mendapatkan token',
                details: data
            });
        }
    } catch (error) {
        return res.status(500).json({ 
            error: 'Server error',
            message: error.message
        });
    }
}