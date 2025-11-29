import {
  AlertCircle,
  Camera,
  Download,
  Loader2,
  Smartphone,
  Monitor,
  Tablet,
  RefreshCw,
  Globe,
  Maximize2,
  ChevronRight,
  Layout,
  ShieldAlert,
  ArrowLeft
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export default function WebsiteScreenshot() {
  const [url, setUrl] = useState('');
  const [currentUrl, setCurrentUrl] = useState('');
  const [iframeUrl, setIframeUrl] = useState(''); // Track actual iframe URL for navigation
  const [loading, setLoading] = useState<boolean>(false);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [error, setError] = useState<string>('');
  const [screenSize, setScreenSize] = useState({ width: 425, height: 796, label: 'Mobile' });
  const [useProxy, setUseProxy] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const [zoom, setZoom] = useState(100);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const env = import.meta.env;

  const screenSizes = [
    { width: 375, height: 667, label: 'iPhone SE', icon: Smartphone },
    { width: 390, height: 844, label: 'iPhone 12/13', icon: Smartphone },
    { width: 425, height: 796, label: 'Mobile', icon: Smartphone },
    { width: 768, height: 1024, label: 'Tablet', icon: Tablet },
    { width: 1024, height: 768, label: 'Landscape', icon: Tablet },
    { width: 1440, height: 900, label: 'Desktop', icon: Monitor },
  ];

  const zoomLevels = [25, 50, 75, 100, 125, 150, 200, 300, 400];

  const loadWebsite = () => {
    if (!url) {
      setError('Please enter a URL');
      return;
    }

    let validUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      validUrl = 'https://' + url;
    }

    try {
      new URL(validUrl);

      // If using proxy, wrap the URL with your own proxy server
      const displayUrl = useProxy
        ? `${env.VITE_PROXY_URL}?url=${encodeURIComponent(validUrl)}`
        : validUrl;

      setCurrentUrl(displayUrl);
      setIframeUrl(validUrl); // Store the original URL for screenshot
      setError('');
      setScreenshot(null);
      setCanGoBack(false);

      // Check if URL is likely to be blocked (only warn if not using proxy)
      if (!useProxy) {
        const blockedDomains = ['google.com', 'youtube.com', 'facebook.com', 'twitter.com', 'instagram.com', 'linkedin.com'];
        const hostname = new URL(validUrl).hostname;
        const isLikelyBlocked = blockedDomains.some(domain => hostname.includes(domain));

        if (isLikelyBlocked) {
          setError('⚠️ This website may block iframe preview. Try enabling the proxy option below!');
        }
      }
    } catch {
      setError('Please enter a valid URL');
    }
  };

  const goBack = () => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      // Send message to proxy-injected script
      iframeRef.current.contentWindow.postMessage({ type: 'GO_BACK' }, '*');
    }
  };

  // Listen to messages from the proxy-injected script
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'URL_CHANGED' && event.data.url) {
        setIframeUrl(event.data.url);
        // If we receive a URL change, it implies we might be able to go back
        // Ideally the proxy would tell us history length, but for now we assume navigation happened
        if (event.data.url !== currentUrl) {
          setCanGoBack(true);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [currentUrl]);

  // No longer needed as we use postMessage
  const handleIframeLoad = () => { };

  const captureScreenshot = async () => {
    if (!iframeRef.current || !currentUrl) {
      setError('Please load a website first');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const API_KEY = env.VITE_SCREENSHOT_API_KEY || 'demo';

      // Use the current iframe URL for screenshot, which updates as user navigates
      const targetUrl = iframeUrl || url;
      const screenshotUrl = `https://api.screenshotmachine.com?key=${API_KEY}&url=${encodeURIComponent(targetUrl)}&dimension=${screenSize.width}x${screenSize.height}&format=png&zoom=${zoom}`;

      const img = new Image();
      img.crossOrigin = 'anonymous';

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = screenshotUrl;
      });

      setScreenshot(screenshotUrl);
    } catch (err) {
      setError('Failed to capture screenshot. Try using the API method instead.');
    } finally {
      setLoading(false);
    }
  };

  const openScreenshot = () => {
    if (!screenshot) return;
    window.open(screenshot, '_blank');
  };



  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg shadow-lg shadow-indigo-200">
              <Camera className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
              SnapShot Pro
            </h1>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-500">
            <span className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full font-medium">
              <Globe className="w-4 h-4 text-slate-400" />
              Web Capture Tool
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Control Bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8 transition-all hover:shadow-md">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* URL Input */}
            <div className="flex-1 relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Globe className="w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              </div>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && loadWebsite()}
                placeholder="Enter website URL (e.g., example.com)"
                className="block w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={loadWebsite}
                className="px-6 py-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 focus:ring-4 focus:ring-slate-100 transition-all font-medium flex items-center gap-2 shadow-lg shadow-slate-200"
              >
                <RefreshCw className="w-5 h-5" />
                Load
              </button>
              <button
                onClick={captureScreenshot}
                disabled={loading || !currentUrl}
                className="px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 focus:ring-4 focus:ring-indigo-100 transition-all font-medium flex items-center gap-2 shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Capturing...
                  </>
                ) : (
                  <>
                    <Camera className="w-5 h-5" />
                    Capture
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Settings & Toolbar */}
          <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-2">Viewport</span>
              {screenSizes.map((size) => {
                const Icon = size.icon;
                const isActive = screenSize.label === size.label;
                return (
                  <button
                    key={size.label}
                    onClick={() => setScreenSize(size)}
                    className={`
                      flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all
                      ${isActive
                        ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }
                    `}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                    {size.label}
                    <span className={`text-xs ${isActive ? 'text-indigo-400' : 'text-slate-300'}`}>
                      {size.width}x{size.height}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col flex-wrap items-start gap-6">
              {/* Zoom Control */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Zoom</span>
                <select
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer"
                >
                  {zoomLevels.map((level) => (
                    <option key={level} value={level}>
                      {level}%
                    </option>
                  ))}
                </select>
              </div>

              {/* Proxy Toggle */}
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={useProxy}
                    onChange={(e) => setUseProxy(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                  />
                  Use Proxy
                </label>
                <div className="group relative">
                  <ShieldAlert className="w-4 h-4 text-slate-400 cursor-help" />
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-slate-800 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                    Enables viewing sites that block iframes (like Google). Requires local proxy server.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </div>
          )}
        </div>

        {/* Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {/* Preview Panel */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Layout className="w-5 h-5 text-indigo-500" />
                Live Preview
              </h2>
              {currentUrl && (
                <div className="flex items-center gap-2">
                  {canGoBack && (
                    <button
                      onClick={goBack}
                      className="text-xs font-medium px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg flex items-center gap-1 transition-colors"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      Back
                    </button>
                  )}
                  <a
                    href={useProxy ? new URL(currentUrl).searchParams.get('url') || '#' : currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1 transition-colors"
                  >
                    Open Original
                    <ChevronRight className="w-3 h-3" />
                  </a>
                  <span className="text-xs font-medium px-2.5 py-1 bg-green-100 text-green-700 rounded-full animate-pulse">
                    Active
                  </span>
                </div>
              )}
            </div>

            <div className="bg-slate-100 rounded-2xl border border-slate-200 p-8 min-h-[600px] flex items-center justify-center overflow-hidden relative group">
              <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] opacity-50" />

              {currentUrl ? (
                <div className="flex flex-col items-center w-full">
                  <div
                    className="bg-white rounded-lg shadow-2xl overflow-hidden transition-all duration-500 ease-in-out relative z-10 ring-1 ring-slate-900/5"
                    style={{
                      width: screenSize.width,
                      height: screenSize.height,
                      transform: 'scale(0.85)', // Scale down to fit better
                      transformOrigin: 'top center',
                      marginBottom: `-${screenSize.height * 0.15}px` // Compensate for scale
                    }}
                  >
                    <iframe
                      ref={iframeRef}
                      src={currentUrl}
                      onLoad={handleIframeLoad}
                      className="w-full h-full bg-white"
                      title="Website Preview"
                      sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
                    />
                  </div>
                  {!useProxy && (
                    <div className="mt-8 p-3 bg-yellow-50 border border-yellow-100 rounded-xl max-w-md text-center relative z-20 shadow-sm">
                      <p className="text-xs text-yellow-800">
                        <strong>Note:</strong> If the site is blank, it might be blocking previews. Try enabling "Use Proxy" above.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center relative z-10">
                  <div className="w-20 h-20 bg-white rounded-2xl shadow-sm border border-slate-200 flex items-center justify-center mx-auto mb-4">
                    <Monitor className="w-10 h-10 text-slate-300" />
                  </div>
                  <h3 className="text-slate-900 font-medium mb-1">Ready to Capture</h3>
                  <p className="text-slate-500 text-sm max-w-xs mx-auto">
                    Enter a URL above to load the website preview and start capturing screenshots.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Result Panel */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Maximize2 className="w-5 h-5 text-indigo-500" />
                Result
              </h2>
              {screenshot && (
                <button
                  onClick={openScreenshot}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  Open Image
                </button>
              )}
            </div>

            <div className="bg-slate-100 rounded-2xl border border-slate-200 p-8 min-h-[600px] flex items-center justify-center relative">
              <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] opacity-50" />

              {screenshot ? (
                <div className="relative z-10 group">
                  <div className="bg-white rounded-lg shadow-2xl overflow-hidden ring-1 ring-slate-900/5 transition-transform duration-300 hover:scale-[1.02]">
                    <img
                      src={screenshot}
                      alt="Website screenshot"
                      className="max-w-full h-auto"
                      style={{ maxHeight: '600px' }}
                    />
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/10 backdrop-blur-[1px] rounded-lg">
                    <button
                      onClick={openScreenshot}
                      className="bg-white text-slate-900 px-6 py-3 rounded-xl font-medium shadow-xl transform translate-y-2 group-hover:translate-y-0 transition-all flex items-center gap-2"
                    >
                      <Download className="w-5 h-5" />
                      Open Image
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center relative z-10">
                  <div className="w-20 h-20 bg-white rounded-2xl shadow-sm border border-slate-200 flex items-center justify-center mx-auto mb-4 border-dashed border-2 border-slate-300">
                    <Camera className="w-10 h-10 text-slate-300" />
                  </div>
                  <h3 className="text-slate-900 font-medium mb-1">No Screenshot Yet</h3>
                  <p className="text-slate-500 text-sm max-w-xs mx-auto">
                    Your captured screenshots will appear here, ready for download.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}