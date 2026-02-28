const express = require('express');
const axios = require('axios');
const app = express();

// We don't use a fixed "currentOrigin" variable because Serverless 
// functions reset. We'll try to detect the origin from the URL.
app.get('/proxy', async (req, res) => {
    let targetUrl = req.query.url;
    if (!targetUrl) return res.send("Please enter a URL.");

    if (!targetUrl.startsWith('http')) targetUrl = 'https://' + targetUrl;

    try {
        const urlObj = new URL(targetUrl);
        const origin = urlObj.origin;

        const response = await axios.get(targetUrl, {
            headers: { 
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' 
            },
            timeout: 8000 // Vercel has a 10s limit, we cut off at 8s
        });

        let html = response.data;

        // Inject <base> tag so relative CSS/JS points to the real site
        const baseTag = `<base href="${origin}/">`;
        html = html.replace('<head>', `<head>${baseTag}`);

        // Hijack links to stay in proxy
        const hijacker = `
            <script>
                document.addEventListener('click', e => {
                    const a = e.target.closest('a');
                    if (a && a.href && !a.href.startsWith('javascript') && !a.href.startsWith('#')) {
                        e.preventDefault();
                        const newUrl = new URL(a.href, window.location.href).href;
                        window.location.href = '/proxy?url=' + encodeURIComponent(newUrl);
                    }
                });
            </script>`;
        html = html.replace('</body>', hijacker + '</body>');

        res.set({
            'Content-Type': 'text/html',
            'X-Frame-Options': 'ALLOWALL',
            'Access-Control-Allow-Origin': '*',
            'Content-Security-Policy': "default-src * 'unsafe-inline' 'unsafe-eval'; img-src * data:; style-src * 'unsafe-inline';"
        });

        res.send(html);
    } catch (e) {
        res.status(500).send(`Error: ${e.message}`);
    }
});

// Export the app for Vercel
module.exports = app;