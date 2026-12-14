import app from "./app.js";
import { env } from "./config/env.js";

const port = Number(process.env.PORT) || env.API_PORT;
const host = process.env.PORT ? "0.0.0.0" : "127.0.0.1";

app.listen(port, host, () => {
  console.log(`Drizz Solar API listening on http://${host}:${port}`);
});

export default app;
