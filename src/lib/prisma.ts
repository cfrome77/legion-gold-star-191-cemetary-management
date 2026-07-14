// src/lib/prisma.ts
import { PrismaClient } from "../generated/prisma";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import Database from "better-sqlite3";

// Initialize the database
const sqlite = new Database("./prisma/dev.db");
const adapter = new PrismaBetterSqlite3({
  url: process.env["DATABASE_URL"] || "file:./dev.db",
});

// Export the client
export const prisma = new PrismaClient({ adapter });