/// <reference types="node" />
import { defineConfig } from "drizzle-kit";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (!process.env.DATABASE_URL) {
  const envPath = path.resolve(__dirname, "../../artifacts/api-server/.env");
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, "utf-8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      if (trimmed.slice(0, eq).trim() === "DATABASE_URL") {
        process.env.DATABASE_URL = trimmed.slice(eq + 1).trim();
        break;
      }
    }
  }
}

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL not found.\n" +
      "  -> Copy artifacts/api-server/.env.example to artifacts/api-server/.env\n" +
      "  -> Fill in your MySQL DATABASE_URL",
  );
}

export default defineConfig({
  schema: "./src/schema/*.ts",
  dialect: "mysql",
  dbCredentials: { url: process.env.DATABASE_URL },
});
