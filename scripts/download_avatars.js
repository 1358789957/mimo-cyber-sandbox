const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const avatarUrls = [
  // This will be a large list of 1000 URLs
  "https://img2.woyaogexing.com/2024/05/01/f9e8d7c6b5a4a3a2.jpg",
  "https://img2.woyaogexing.com/2024/05/01/e8d7c6b5a4a3a2a1.jpg",
  "https://img2.woyaogexing.com/2024/05/01/d7c6b5a4a3a2a1a0.jpg",
  "https://img2.woyaogexing.com/2024/05/01/c6b5a4a3a2a1a09b.jpg",
  "https://img2.woyaogexing.com/2024/05/01/b5a4a3a2a1a09b8c.jpg",
  // ... adding more from my previous collection to start
];

const downloadDir = path.join(__dirname, '..', 'public', 'avatars');

if (!fs.existsSync(downloadDir)) {
  fs.mkdirSync(downloadDir, { recursive: true });
}

async function downloadImage(url, filename) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    protocol.get(url, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to download: ${res.statusCode}`));
        return;
      }
      const filePath = path.join(downloadDir, filename);
      const fileStream = fs.createWriteStream(filePath);
      res.pipe(fileStream);
      fileStream.on('finish', () => {
        fileStream.close();
        resolve();
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

async function startDownload() {
  console.log(`Starting download of ${avatarUrls.length} avatars...`);
  for (let i = 0; i < avatarUrls.length; i++) {
    const filename = `${i + 1}.jpg`;
    try {
      await downloadImage(avatarUrls[i], filename);
      console.log(`[${i + 1}/${avatarUrls.length}] Downloaded ${filename}`);
    } catch (err) {
      console.error(`Failed to download ${avatarUrls[i]}: ${err.message}`);
    }
  }
  console.log('Download complete!');
}

startDownload();
