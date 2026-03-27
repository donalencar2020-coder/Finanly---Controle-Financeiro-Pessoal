import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import dotenv from "dotenv";
import { PluggyClient } from "pluggy-sdk";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PLUGGY_CLIENT_ID = process.env.PLUGGY_CLIENT_ID;
const PLUGGY_CLIENT_SECRET = process.env.PLUGGY_CLIENT_SECRET || process.env.PLUGGY_CLIENT_SEC;

const pluggyClient = new PluggyClient({
  clientId: PLUGGY_CLIENT_ID || "",
  clientSecret: PLUGGY_CLIENT_SECRET || "",
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // --- Pluggy API Routes ---

  // Create a connection token for the frontend widget
  app.get("/api/pluggy/connect-token", async (req, res) => {
    try {
      if (!PLUGGY_CLIENT_ID || !PLUGGY_CLIENT_SECRET) {
        return res.status(500).json({ error: "Pluggy credentials not configured" });
      }
      const data = await pluggyClient.createConnectToken();
      res.json(data);
    } catch (error) {
      console.error("Error creating connect token:", error);
      res.status(500).json({ error: "Failed to create connect token" });
    }
  });

  // Fetch accounts for a specific item (connection)
  app.get("/api/pluggy/accounts/:itemId", async (req, res) => {
    try {
      const { itemId } = req.params;
      const accounts = await pluggyClient.fetchAccounts(itemId);
      res.json(accounts);
    } catch (error) {
      console.error("Error fetching accounts:", error);
      res.status(500).json({ error: "Failed to fetch accounts" });
    }
  });

  // Fetch transactions for a specific account
  app.get("/api/pluggy/transactions/:accountId", async (req, res) => {
    try {
      const { accountId } = req.params;
      const { from, to } = req.query;
      const transactions = await pluggyClient.fetchTransactions(accountId, {
        from: from as string,
        to: to as string,
      });
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ error: "Failed to fetch transactions" });
    }
  });

  // --- Vite / Static Assets ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
