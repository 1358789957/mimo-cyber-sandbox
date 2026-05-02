import { app, BrowserWindow, ipcMain, net } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

process.env.APP_ROOT = path.join(__dirname, '..');
// app.disableHardwareAcceleration(); // REMOVED: We WANT GPU acceleration for native performance

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - SystemJS ./index.html
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron');
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist');

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST;

let win: BrowserWindow | null;

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'AI 漂流瓶',
    icon: path.join(process.env.VITE_PUBLIC, 'favicon.ico'),
    frame: false, // Make it frameless for modern native look
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0f172a', // Matches our dark theme
      symbolColor: '#f8fafc',
      height: 35
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      webSecurity: false,
      nodeIntegration: false,
      contextIsolation: true,
    },
    backgroundColor: '#0f172a',
  });

  win.setMenu(null);

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(RENDERER_DIST, 'index.html'));
  }
}

// IPC Handle for AI Requests to bypass CORS
ipcMain.handle('chat-completion', async (_event, { url, apiKey, model, prompt, temperature, presence_penalty, frequency_penalty }) => {
  try {
    const response = await net.fetch(`${url}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
        "Accept": "application/json",
        "User-Agent": "Mozilla/5.0 AI-Drift-Bottle/1.0"
      },
      body: JSON.stringify({
        model: model,
        messages: [{ role: "user", content: prompt }],
        temperature: temperature || 1.0,
        presence_penalty: presence_penalty || 0,
        frequency_penalty: frequency_penalty || 0
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (err: any) {
    console.error("IPC AI Request failed:", err);
    throw err;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
    win = null;
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.whenReady().then(createWindow);
