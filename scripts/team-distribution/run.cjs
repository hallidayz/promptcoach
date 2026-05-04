/**
 * Loads `.env` from this folder, then starts the Next.js standalone server.
 * The stock `server.js` does not read `.env` files by itself.
 */
const path = require("path");
const fs = require("fs");

const root = __dirname;
const envPath = path.join(root, ".env");

if (fs.existsSync(envPath)) {
  require("dotenv").config({ path: envPath });
} else {
  console.warn(
    "[Prompt Coach] No .env file found next to run.cjs. Set environment variables another way or copy env.example to .env."
  );
}

require(path.join(root, "server.js"));
