// proxy-server.js
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { URL } = require('url');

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

// Helper function to rewrite URLs in HTML/CSS
function rewriteUrls(content, targetUrl, proxyUrl, contentType) {
    if (!content || typeof content !== 'string') return content;

    const parsedUrl = new URL(targetUrl);
    const baseUrl = `${parsedUrl.protocol}//${parsedUrl.host}`;

    // For HTML content
    if (contentType && contentType.includes('text/html')) {
        // Rewrite absolute URLs
        content = content.replace(
            /(href|src|action|data)=["']https?:\/\/[^"']+["']/gi,
            (match) => {
                const url = match.match(/["'](https?:\/\/[^"']+)["']/)[1];
                return match.replace(url, `${proxyUrl}?url=${encodeURIComponent(url)}`);
            }
        );

        // Rewrite protocol-relative URLs (//example.com/style.css)
        content = content.replace(
            /(href|src|action|data)=["']\/\/[^"']+["']/gi,
            (match) => {
                const url = match.match(/["'](\/\/[^"']+)["']/)[1];
                const fullUrl = `${parsedUrl.protocol}${url}`;
                return match.replace(url, `${proxyUrl}?url=${encodeURIComponent(fullUrl)}`);
            }
        );

        // Rewrite root-relative URLs (/path/to/resource)
        content = content.replace(
            /(href|src|action|data)=["'](\/[^"']*?)["']/gi,
            (match, attr, path) => {
                if (path.startsWith('//')) return match; // Already handled above
                const fullUrl = `${baseUrl}${path}`;
                return `${attr}="${proxyUrl}?url=${encodeURIComponent(fullUrl)}"`;
            }
        );

        // Rewrite relative URLs (./path or path/to/resource)
        content = content.replace(
            /(href|src|action|data)=["'](?!https?:\/\/|\/\/|\/|#|data:)([^"']+)["']/gi,
            (match, attr, path) => {
                const currentDir = targetUrl.substring(0, targetUrl.lastIndexOf('/') + 1);
                const fullUrl = new URL(path, currentDir).href;
                return `${attr}="${proxyUrl}?url=${encodeURIComponent(fullUrl)}"`;
            }
        );

        // Add base tag to help with relative URLs
        if (!content.includes('<base')) {
            content = content.replace(
                /<head>/i,
                `<head>\n  <base href="${baseUrl}/">`
            );
        }

        // Rewrite inline styles with url()
        content = content.replace(
            /url\(['"]?(?!data:)([^'")\s]+)['"]?\)/gi,
            (match, url) => {
                if (url.startsWith('http://') || url.startsWith('https://')) {
                    return `url('${proxyUrl}?url=${encodeURIComponent(url)}')`;
                }
                const fullUrl = new URL(url, baseUrl).href;
                return `url('${proxyUrl}?url=${encodeURIComponent(fullUrl)}')`;
            }
        );
    }

    // For CSS content
    if (contentType && contentType.includes('text/css')) {
        // Rewrite url() in CSS
        content = content.replace(
            /url\(['"]?(?!data:)([^'")\s]+)['"]?\)/gi,
            (match, url) => {
                if (url.startsWith('http://') || url.startsWith('https://')) {
                    return `url('${proxyUrl}?url=${encodeURIComponent(url)}')`;
                }
                if (url.startsWith('//')) {
                    const fullUrl = `${parsedUrl.protocol}${url}`;
                    return `url('${proxyUrl}?url=${encodeURIComponent(fullUrl)}')`;
                }
                if (url.startsWith('/')) {
                    const fullUrl = `${baseUrl}${url}`;
                    return `url('${proxyUrl}?url=${encodeURIComponent(fullUrl)}')`;
                }
                const currentDir = targetUrl.substring(0, targetUrl.lastIndexOf('/') + 1);
                const fullUrl = new URL(url, currentDir).href;
                return `url('${proxyUrl}?url=${encodeURIComponent(fullUrl)}')`;
            }
        );

        // Rewrite @import statements
        content = content.replace(
            /@import\s+['"]([^'"]+)['"]/gi,
            (match, url) => {
                if (url.startsWith('http://') || url.startsWith('https://')) {
                    return `@import '${proxyUrl}?url=${encodeURIComponent(url)}'`;
                }
                const fullUrl = new URL(url, baseUrl).href;
                return `@import '${proxyUrl}?url=${encodeURIComponent(fullUrl)}'`;
            }
        );
    }

    // Inject communication script for iframe control
    if (contentType && contentType.includes('text/html')) {
        const script = `
        <script>
            (function() {
                // Send current URL to parent
                const sendUrl = () => {
                    try {
                        window.parent.postMessage({
                            type: 'URL_CHANGED',
                            url: '${targetUrl}' // We inject the server-side known target URL
                        }, '*');
                    } catch(e) {}
                };
                sendUrl();

                // Listen for back command
                window.addEventListener('message', (event) => {
                    if (event.data && event.data.type === 'GO_BACK') {
                        window.history.back();
                    }
                });
            })();
        </script>
        `;

        if (content.includes('</body>')) {
            content = content.replace('</body>', `${script}</body>`);
        } else {
            content += script;
        }
    }

    return content;
}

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
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                'Accept-Encoding': 'gzip, deflate, br',
                'Cache-Control': 'no-cache',
                'Pragma': 'no-cache'
            },
            timeout: 30000, // 30 second timeout
            maxRedirects: 5,
            validateStatus: (status) => status < 500,
            responseType: 'arraybuffer' // Get binary data to handle encoding properly
        });

        console.log(response);

        const contentType = response.headers['content-type'] || '';
        let content = response.data;

        // Convert buffer to string for text content
        if (contentType.includes('text/') || contentType.includes('application/javascript') || contentType.includes('application/json')) {
            content = content.toString('utf-8');

            // Get the proxy URL (where this server is accessible)
            const proxyUrl = `${req.protocol}://${req.get('host')}/proxy`;

            // Rewrite URLs in the content
            content = rewriteUrls(content, targetUrl, proxyUrl, contentType);
        }

        // Set response headers
        res.setHeader('Content-Type', contentType);
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        // Remove frame-blocking headers
        // (X-Frame-Options and CSP are not set, which allows framing)

        // Send the response
        res.send(content);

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
