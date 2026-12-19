import { createApp } from "./app.js";
const { app, close } = createApp({
  dbPath: process.env.DB_PATH,
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_MODEL,
  adminKey: process.env.OPENAI_ADMIN_KEY,
});
const port = Number(process.env.PORT) || 3001;
const server = app.listen(port, process.env.BIND_ADDRESS || "127.0.0.1", () => {
  console.log(`Dagglimt kör på port ${port}`);
});
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.once(signal, () => {
    server.close(() => {
      close();
      process.exit(0);
    });
  });
}
