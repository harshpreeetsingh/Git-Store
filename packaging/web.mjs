import fs from 'node:fs'
const html=fs.readFileSync('dist/index.html','utf8').replace('</head>',`<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./icon.png"><meta name="theme-color" content="#010409"><meta name="apple-mobile-web-app-capable" content="yes"></head>`).replace('</body>',`<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})</script></body>`)
fs.writeFileSync('docs/app/index.html',html)
