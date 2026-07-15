const WebSocket = require("ws");
const http = require("http");

const wsUrl = process.env.AGY_BROWSER_WS_URL;
if (!wsUrl) {
  console.error("AGY_BROWSER_WS_URL environment variable is not defined");
  process.exit(1);
}

console.log("Connecting to Browser WebSocket:", wsUrl);

const portMatch = wsUrl.match(/:(\d+)\//);
const port = portMatch ? portMatch[1] : "62740";

http.get(`http://127.0.0.1:${port}/json`, (res) => {
  let data = "";
  res.on("data", chunk => data += chunk);
  res.on("end", () => {
    try {
      const targets = JSON.parse(data);
      const appTarget = targets.find(t => t.url.includes("localhost:5173") || t.title.includes("SwiftServe"));
      if (!appTarget) {
        connectToTarget(wsUrl);
      } else {
        connectToTarget(appTarget.webSocketDebuggerUrl);
      }
    } catch (e) {
      connectToTarget(wsUrl);
    }
  });
}).on("error", (err) => {
  connectToTarget(wsUrl);
});

function connectToTarget(url) {
  const ws = new WebSocket(url);
  
  ws.on("open", () => {
    console.log("Network Debugger Connection Open");
    ws.send(JSON.stringify({ id: 1, method: "Network.enable" }));
    ws.send(JSON.stringify({ id: 2, method: "Page.enable" }));
    
    console.log("Navigating to http://localhost:5173/ ...");
    ws.send(JSON.stringify({
      id: 3,
      method: "Page.navigate",
      params: { url: "http://localhost:5173/" }
    }));
    
    setTimeout(() => {
      ws.close();
      process.exit(0);
    }, 4000);
  });
  
  ws.on("message", (message) => {
    const data = JSON.parse(message);
    
    // Log response received
    if (data.method === "Network.responseReceived") {
      const response = data.params.response;
      if (response.status >= 400) {
        console.error(`[Network Error] Status ${response.status} for URL: ${response.url}`);
      } else {
        console.log(`[Network Success] Status ${response.status} for URL: ${response.url}`);
      }
    }
    
    // Log request failed (e.g. DNS or connection errors)
    if (data.method === "Network.loadingFailed") {
      console.error(`[Network Failed] Error: ${data.params.errorText} for RequestId: ${data.params.requestId}`);
    }
  });
}
