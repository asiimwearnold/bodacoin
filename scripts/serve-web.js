const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env.momo") });
const momoSandbox = require("./momo-sandbox");
const demoOrders = require("./demo-orders");

const root = path.resolve(__dirname, "..", "web");
const initialPort = Number(process.env.PORT || 4173);
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(payload));
}

function readJsonBody(request, maxBytes = 4096) {
  return new Promise((resolve, reject) => {
    let body = "";
    let size = 0;
    let tooLarge = false;
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      size += Buffer.byteLength(chunk);
      if (size > maxBytes) {
        tooLarge = true;
        return;
      }
      body += chunk;
    });
    request.on("end", () => {
      if (tooLarge) return reject(Object.assign(new Error("Request body is too large."), { statusCode: 413 }));
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(Object.assign(new Error("Request body must be valid JSON."), { statusCode: 400 }));
      }
    });
    request.on("error", () => reject(Object.assign(new Error("Could not read the request."), { statusCode: 400 })));
  });
}

async function serveApi(request, response, url) {
  if (url.pathname === "/api/demo-orders" && request.method === "GET") {
    sendJson(response, 200, { orders: demoOrders.listOrders() });
    return true;
  }

  if (url.pathname === "/api/demo-inventory" && request.method === "GET") {
    sendJson(response, 200, demoOrders.getDemoTreasury());
    return true;
  }

  if (url.pathname === "/api/demo-orders" && request.method === "POST") {
    const body = await readJsonBody(request);
    sendJson(response, 201, demoOrders.createOrder(body));
    return true;
  }

  const demoOrderStatusMatch = url.pathname.match(/^\/api\/demo-orders\/([^/]+)\/status$/);
  if (demoOrderStatusMatch && request.method === "POST") {
    const body = await readJsonBody(request);
    sendJson(response, 200, demoOrders.updateOrderStatus(decodeURIComponent(demoOrderStatusMatch[1]), body.status));
    return true;
  }

  if (url.pathname === "/api/momo/config" && request.method === "GET") {
    sendJson(response, 200, {
      configured: momoSandbox.isConfigured(),
      environment: "sandbox",
      testCurrency: "EUR",
      realMoney: false,
      creditsOnchainBoda: false,
      demoBodaPerEur: 100,
    });
    return true;
  }

  if (url.pathname === "/api/momo/demo-balance" && request.method === "GET") {
    sendJson(response, 200, momoSandbox.getDemoBalance());
    return true;
  }

  if (url.pathname === "/api/momo/request-to-pay" && request.method === "POST") {
    const body = await readJsonBody(request);
    const result = await momoSandbox.requestTestPayment({ scenario: body.scenario, amount: body.amount });
    sendJson(response, 202, result);
    return true;
  }

  const statusMatch = url.pathname.match(/^\/api\/momo\/status\/([^/]+)$/);
  if (statusMatch && request.method === "GET") {
    const result = await momoSandbox.getTestPaymentStatus(decodeURIComponent(statusMatch[1]));
    sendJson(response, 200, result);
    return true;
  }

  if (url.pathname.startsWith("/api/")) {
    sendJson(response, 404, { error: "API route not found." });
    return true;
  }
  return false;
}

const serveFile = (request, response) => {
  const pathname = new URL(request.url, "http://localhost").pathname;
  const relativePath = pathname === "/" ? "index.html" : decodeURIComponent(pathname.slice(1));
  const filePath = path.resolve(root, relativePath);
  if (!filePath.startsWith(root + path.sep)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500).end("Not found");
      return;
    }
    response.writeHead(200, { "Content-Type": contentTypes[path.extname(filePath)] || "application/octet-stream" });
    response.end(content);
  });
};

function listen(port) {
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      if (await serveApi(request, response, url)) return;
      serveFile(request, response);
    } catch (error) {
      const statusCode = Number(error?.statusCode) || 500;
      const message = statusCode >= 500 ? "The local preview could not complete this request." : error.message;
      sendJson(response, statusCode, { error: message });
    }
  });
  const handleListenError = (error) => {
    if (error.code === "EADDRINUSE" && port < 65535) {
      console.log(`Port ${port} is already in use; trying ${port + 1}...`);
      listen(port + 1);
      return;
    }
    console.error(`Could not start the Boda Coin preview on port ${port}:`, error.message);
    process.exitCode = 1;
  };

  server.once("error", handleListenError);
  server.listen(port, "127.0.0.1", () => {
    server.removeListener("error", handleListenError);
    console.log(`Boda Coin preview running at http://127.0.0.1:${port}`);
    console.log("Connect MetaMask on Sepolia to view BODA. MTN requests are sandbox-only and require .env.momo credentials.");
  });
}

listen(initialPort);
