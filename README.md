# After the Last Human Click

Site for UN IGF 2026 Internet Governance Lab Proposal #35 (the AI Traffic Accounting Compact), served at unigf.builtatprequate.com.

- `site/` static pages, scripts and media (Vercel output directory)
- `api/` Vercel functions: robots.txt checker, vote, defaults game, and the Compact pledge (`/api/pledge`, export at `/api/pledges`)
- Pledges are stored in a private Vercel Blob store (`BLOB_READ_WRITE_TOKEN`); the export needs `PLEDGE_ADMIN_KEY`.

Authors: Tanmay Arora, Himani Todi, Bhavika Pattani.
