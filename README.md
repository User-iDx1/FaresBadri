# FaresBadri

A static, responsive bilingual (Arabic/English) portfolio with an about section,
service estimates, WhatsApp project requests, a project builder, selected work,
skills, social links, searchable FAQs, and a booking-request calendar.

Open `index.html` locally or publish the repository with a static host. The
service prices in Jordanian dinars are indicative estimates and should be
reviewed and updated in `index.html` before being treated as current offers.
The booking form prepares a message; it does not reserve a time or create a
Google Meet/Zoom link. A booking is confirmed only after direct agreement.

## Security and deployment

The page is static and does not store form submissions or use a backend. Visitors
review and choose whether to send request details through WhatsApp. Never include
passwords, payment details, or other sensitive information in a request.
No website can be guaranteed unhackable; protect the hosting account with
strong unique credentials and multi-factor authentication.

The inline script is restricted by a hash-based Content Security Policy in the
HTML. `_headers` contains additional response-header configuration for hosts
that support the Netlify/Cloudflare Pages headers-file format. GitHub Pages does
not apply `_headers` as response headers, so those additional headers are not
provided by this repository's GitHub Pages deployment.
