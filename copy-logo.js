const fs = require('fs');
const path = require('path');
const source = "C:/Users/myura/.gemini/antigravity/brain/fc661e0d-2f82-4801-9ca3-73657bdbf4c1/media__1775488943713.png";
const targetDir = path.join(__dirname, 'public');
const target = path.join(targetDir, 'uok_logo.png');

if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

try {
    fs.copyFileSync(source, target);
    console.log("✅ Logo successfully copied to public folder.");
} catch (e) {
    console.error("❌ Failed to copy logo:", e);
}
