// proxy-server.js
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS for all origins (adjust in production)
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'OPTIONS'],
    credentials: true
}));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Proxy server is running' });
});

// Main proxy endpoint
app.get('/proxy', async (req, res) => {
    const targetUrl = req.query.url;

    if (!targetUrl) {
        return res.status(400).json({
            error: 'Missing URL parameter',
            usage: '/proxy?url=https://example.com'
        });
    }

    try {
        // Validate URL
        new URL(targetUrl);

        console.log(`Proxying request to: ${targetUrl}`);

        // Fetch the target website
        const response = await axios.get(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
                'Accept-Encoding': 'gzip, deflate, br',
                'DNT': '1',
                'Connection': 'keep-alive',
                'Upgrade-Insecure-Requests': '1'
            },
            timeout: 15000, // 15 second timeout
            maxRedirects: 5,
            validateStatus: (status) => status < 500 // Accept any status < 500
        });

        // Set response headers (remove frame-blocking headers)
        res.setHeader('Content-Type', response.headers['content-type'] || 'text/html');
        res.setHeader('Access-Control-Allow-Origin', '*');

        // Remove headers that block iframes
        const headersToRemove = [
            'x-frame-options',
            'content-security-policy',
            'x-content-security-policy'
        ];

        // Send the response
        res.send(response.data);

    } catch (error) {
        console.error('Proxy error:', error.message);

        if (error.code === 'ENOTFOUND') {
            return res.status(404).json({
                error: 'Website not found',
                details: 'Could not resolve the domain name'
            });
        }

        if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
            return res.status(504).json({
                error: 'Request timeout',
                details: 'The website took too long to respond'
            });
        }

        res.status(error.response?.status || 500).json({
            error: 'Failed to fetch website',
            details: error.message,
            url: targetUrl
        });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`🚀 Proxy server running on http://localhost:${PORT}`);
    console.log(`📡 Proxy endpoint: http://localhost:${PORT}/proxy?url=YOUR_URL`);
    console.log(`💚 Health check: http://localhost:${PORT}/health`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully...');
    process.exit(0);
});
