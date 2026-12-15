// Vercel Function entry. The Express app is built to dist/app.js by `pnpm build`.
// All /api/* requests are forwarded here by the rewrite in vercel.json.
import app from "../dist/app.js";

export default app;
