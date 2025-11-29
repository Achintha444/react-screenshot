import { AlertCircle, Camera, Download, Loader2, Smartphone } from 'lucide-react';
import { useState } from 'react';

export default function WebsiteScreenshot() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState<boolean>(false);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [error, setError] = useState<string>('');

  // API key from environment variable
  const API_KEY = import.meta.env.VITE_SCREENSHOT_API_KEY || 'demo';

  const captureScreenshot = async () => {
    if (!url) {
      setError('Please enter a URL');
      return;
    }

    // Validate URL
    let validUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      validUrl = 'https://' + url;
    }

    try {
      new URL(validUrl);
    } catch {
      setError('Please enter a valid URL');
      return;
    }

    setLoading(true);
    setError('');
    setScreenshot(null);

    try {
      // Mobile dimensions: 425x796
      const screenshotUrl = `https://api.screenshotmachine.com?key=${API_KEY}&url=${encodeURIComponent(validUrl)}&dimension=425x796`;

      // Create an image and wait for it to load
      const img = new Image();
      img.crossOrigin = 'anonymous';

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = screenshotUrl;
      });

      setScreenshot(screenshotUrl);
    } catch (err) {
      setError('Failed to capture screenshot. The website may be blocking screenshots or the URL is invalid.');
    } finally {
      setLoading(false);
    }
  };

  const downloadScreenshot = () => {
    if (!screenshot) return;

    const link = document.createElement('a');
    link.href = screenshot;
    link.download = `screenshot-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-full mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Camera className="w-8 h-8 text-indigo-600" />
            <h1 className="text-3xl font-bold text-gray-800">Website Screenshot Tool</h1>
            <Smartphone className="w-6 h-6 text-gray-500" />
          </div>

          <p className="text-gray-600 mb-6">
            Enter any website URL to capture a mobile-sized screenshot (425x796)
          </p>

          <div className="space-y-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && captureScreenshot()}
                placeholder="Enter website URL (e.g., example.com)"
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <button
                onClick={captureScreenshot}
                disabled={loading}
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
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

            {error && (
              <div className="flex items-start gap-2 p-4 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                <p className="text-red-700">{error}</p>
              </div>
            )}

            {screenshot && (
              <div className="space-y-4 mt-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-semibold text-gray-800">Mobile Screenshot Preview</h2>
                  <button
                    onClick={downloadScreenshot}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                </div>

                <div className="flex justify-center">
                  <div className="border-4 border-gray-300 rounded-2xl overflow-hidden shadow-2xl" style={{ width: '425px' }}>
                    <img
                      src={screenshot}
                      alt="Website screenshot"
                      className="w-full h-auto"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-blue-900 mb-2">How to use:</h3>
            <ul className="text-blue-800 text-sm space-y-1">
              <li>• Enter any website URL (with or without https://)</li>
              <li>• Click "Capture" to take a mobile-sized screenshot (425x796)</li>
              <li>• Download the screenshot to save it locally</li>
              <li>• Configure your API key in the .env file: VITE_SCREENSHOT_API_KEY=your_key</li>
            </ul>
          </div>

          {API_KEY === 'demo' && (
            <div className="mt-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <p className="text-yellow-800 text-sm">
                ⚠️ Using demo API key. Add your own key to .env file for production use.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}