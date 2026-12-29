# FaresBadri

Static, responsive bilingual portfolio with services, a project builder,
filterable projects, skills, AI-lab interface demos, tutorials, social links,
booking calendar, support center, and a browser-only encrypted file vault.
Open `index.html` locally or publish the repository with a static host.
`_headers` contains security headers for hosts that support the
Netlify/Cloudflare Pages headers-file format; use HTTPS.

## Browser file vault

The file vault uses Web Crypto (AES-256-GCM and PBKDF2-HMAC-SHA-256 with
600,000 iterations) to encrypt/decrypt files locally. It does not upload files
or save passphrases. Use a unique passphrase of at least 12 characters and keep
an independent backup. Lost passphrases cannot be recovered. The operation
loads the complete file into memory, so very large files may not work on every
device. Serve the page over HTTPS or `localhost` for Web Crypto support.

The agent-swarm panel is a local visual simulation, not a connected AI service
or autonomous bot system. A real AI integration would need a backend, access
controls, rate limiting, and server-side secret storage. A static HTML page
cannot protect hosting credentials or replace server-side security controls.