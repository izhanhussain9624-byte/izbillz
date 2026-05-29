const fs = require('fs');
const babel = require('@babel/core');

const files = ['preview.html', 'live_preview.html', 'live_preview_RELEASE.html'];
let hasError = false;

files.forEach(file => {
    if (!fs.existsSync(file)) {
        console.warn(`File ${file} does not exist, skipping.`);
        return;
    }
    const content = fs.readFileSync(file, 'utf8');

    // Extract all scripts with type text/babel
    const scriptRegex = /<script type="text\/babel">([\s\S]*?)<\/script>/g;
    let match;

    console.log(`Validating ${file}...`);
    while ((match = scriptRegex.exec(content)) !== null) {
        const code = match[1];
        try {
            babel.transformSync(code, {
                presets: ['@babel/preset-react'],
                filename: file
            });
        } catch (e) {
            console.error(`Syntax error in ${file}:`, e.message);
            hasError = true;
        }
    }
});

if (!hasError) {
    console.log("SUCCESS: No syntax/Babel errors found in any HTML file.");
} else {
    process.exit(1);
}
