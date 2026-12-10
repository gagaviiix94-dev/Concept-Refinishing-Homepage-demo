# Concept Refinishing: homepage preview

Unofficial website design concept, created for demonstration only. Not an official Concept Refinishing website.

Static files, no build step. Open `index.html` directly or serve the folder.

- `index.html`: the homepage
- `contact/index.html`: Contact & Request an Estimate page (`/contact`, form anchor `#request-an-estimate`)
- `privacy-policy/index.html`: Privacy Policy (demonstration copy)
- `css/styles.css`: all styles, shared by both pages
- `js/main.js`: mobile menu, Coming Soon modal, before/after slider (all pages)
- `js/contact.js`: estimate form validation and photo previews
- `images/`: 11 WebP images (illustrative, AI-generated)

Links between pages are relative, so the site works both at a domain root and in a GitHub Pages project folder (`username.github.io/repo/`).

## Estimate form: demonstration mode

`js/contact.js` starts with `FORM_ENDPOINT = null`. In this mode the form validates and previews photos in the browser only: nothing is sent, uploaded or stored, and a valid submission shows the website-preview message.

Set `FORM_ENDPOINT` to an HTTPS URL only after the client approves the site and the Privacy Policy is published. The form then posts `multipart/form-data` (fields: first_name, last_name, email, phone, zip_code, service, furniture_type, project_description, photos[], privacy_acknowledgment) and shows the success message only on a 2xx response. The endpoint must do its own validation, file checks, spam protection and rate limiting. Never put keys or secrets in client-side code.

GitHub Pages: put these files at the repository root, then Settings > Pages > Deploy from a branch > `main` / `(root)`.

The page carries `noindex, nofollow`. Before any production use, verify the customer rating and the phone number with the business.
