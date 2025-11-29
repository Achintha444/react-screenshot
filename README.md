# Screenshot Tool with Custom Proxy Server

Complete setup guide for running the screenshot application with your own proxy server using **pnpm** and nodemon for development.

## 📁 Project Structure

```
screenshot-app/
├── proxy-server/           # Proxy server (Node.js)
│   ├── proxy-server.js
│   ├── package.json
│   ├── nodemon.json
│   └── .env
└── <screenshot-app>/       # React app
```

## 🚀 Quick Setup Instructions

### Prerequisites

```bash
# Install pnpm globally if you haven't already
npm install -g pnpm

# Or using npm
npm i -g pnpm

# Verify installation
pnpm --version
```

### 1. Set Up Proxy Server

```bash
# Create proxy-server directory
mkdir proxy-server
cd proxy-server

# Copy the files:
# - proxy-server.js
# - package.json
# - nodemon.json

# Install dependencies with pnpm
pnpm install

# Create .env file
echo "PORT=3001" > .env

# Start with nodemon (auto-restart on file changes)
pnpm dev
```

The proxy server will run on `http://localhost:3001` and automatically restart when you make changes!

### 2. Set Up React App

```bash
# In your React app directory
cd client

# Create/update .env file
cat > .env << EOF
VITE_SCREENSHOT_API_KEY=your_screenshot_api_key_here
VITE_PROXY_URL=http://localhost:3001/proxy
EOF

# Install dependencies with pnpm (if needed)
pnpm install

# Start the app
pnpm dev
```

## 🔧 Configuration

### Proxy Server (.env)
```bash
PORT=3001
NODE_ENV=development
```

### React App (.env)
```bash
# Screenshot API key from screenshotmachine.com
VITE_SCREENSHOT_API_KEY=demo

# Your proxy server URL
VITE_PROXY_URL=http://localhost:3001/proxy
```

## 🛠️ Development Commands

### Proxy Server

```bash
# Start with auto-restart (recommended for development)
pnpm dev

# Start without auto-restart
pnpm start

# Watch specific files
pnpm watch

# Install/update dependencies
pnpm install

# Add a new dependency
pnpm add package-name

# Add a dev dependency
pnpm add -D package-name
```

**Nodemon Features:**
- ✨ Auto-restarts server when files change
- 📁 Watches `.js`, `.json`, and `.env` files
- ⏱️ 1 second delay before restart
- 🔄 Type `rs` in terminal to manually restart
- 🎨 Colored output for better visibility

### React App

```bash
# Development mode
pnpm dev

# Build for production
pnpm build

# Preview production build
pnpm preview

# Install dependencies
pnpm install
```

## 🎯 Why pnpm?

- **Fast** - Up to 2x faster than npm
- **Efficient** - Saves disk space with hard links
- **Strict** - Better dependency management
- **Compatible** - Works with all npm packages
- **Monorepo** - Great for workspaces

### Deploy Proxy Server

**Option 1: Heroku**
```bash
cd proxy-server
heroku create your-proxy-app
git push heroku main
```

**Option 2: Railway**
```bash
# Connect your GitHub repo and deploy
# Set PORT environment variable
```

**Option 3: DigitalOcean/AWS**
```bash
# Deploy as Node.js app
# Ensure PORT 3001 is open
# Use PM2 for process management
pm2 start proxy-server.js
```

### Update React App

After deploying proxy, update `.env`:
```bash
VITE_PROXY_URL=https://your-proxy-domain.com/proxy
```

## 🧪 Testing

### Test Proxy Server
```bash
# Health check
curl http://localhost:3001/health

# Test proxy
curl "http://localhost:3001/proxy?url=https://example.com"
```

### Test in Browser
1. Start proxy server: `npm start`
2. Start React app: `npm run dev`
3. Load app in browser
4. Toggle "Use Custom Proxy Server"
5. Try loading google.com or youtube.com

## 🔒 Security Considerations

### For Production:

1. **Rate Limiting** - Add rate limiting to prevent abuse
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/proxy', limiter);
```

2. **Allowed Domains** - Restrict which domains can be proxied
```javascript
const ALLOWED_DOMAINS = ['example.com', 'yoursite.com'];

app.get('/proxy', (req, res) => {
  const url = new URL(req.query.url);
  if (!ALLOWED_DOMAINS.includes(url.hostname)) {
    return res.status(403).json({ error: 'Domain not allowed' });
  }
  // ... rest of proxy logic
});
```

3. **Authentication** - Add API key authentication
```javascript
const API_KEY = process.env.PROXY_API_KEY;

app.get('/proxy', (req, res) => {
  if (req.headers['x-api-key'] !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  // ... rest of proxy logic
});
```

4. **CORS** - Restrict origins in production
```javascript
app.use(cors({
  origin: 'https://your-app-domain.com',
  methods: ['GET'],
  credentials: true
}));
```

## 📝 How It Works

1. User enters a URL in the React app
2. If proxy is enabled, URL is sent to your proxy server
3. Proxy server fetches the website and removes frame-blocking headers
4. Content is returned to the iframe
5. User can navigate and capture screenshots

## 🐛 Troubleshooting

**Proxy not connecting:**
- Check if proxy server is running (`npm start`)
- Verify `VITE_PROXY_URL` in React app `.env`
- Check browser console for CORS errors

**Sites still not loading:**
- Some sites use JavaScript to detect iframes
- These can't be bypassed with a simple proxy
- Screenshot API will still work

**Timeout errors:**
- Increase timeout in proxy-server.js (line 36)
- Some sites are slow to respond

## 📚 Resources

- [Express.js Documentation](https://expressjs.com/)
- [Axios Documentation](https://axios-http.com/)
- [Screenshot Machine API](https://screenshotmachine.com/)

## 📄 License

MIT
