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
        console.log("No SwiftServe active browser tab found. Available targets:");
        targets.forEach(t => console.log(`- ${t.title} (${t.url}) [WS: ${t.webSocketDebuggerUrl}]`));
        connectToTarget(wsUrl);
      } else {
        console.log("Found App Target:", appTarget.title, appTarget.webSocketDebuggerUrl);
        connectToTarget(appTarget.webSocketDebuggerUrl);
      }
    } catch (e) {
      console.error("Failed to parse targets JSON:", e);
      connectToTarget(wsUrl);
    }
  });
}).on("error", (err) => {
  console.error("HTTP request error to devtools JSON API:", err);
  connectToTarget(wsUrl);
});

function connectToTarget(url) {
  const ws = new WebSocket(url);
  
  ws.on("open", () => {
    console.log("DevTools WebSocket Connection Open");
    ws.send(JSON.stringify({ id: 1, method: "Runtime.enable" }));
    ws.send(JSON.stringify({ id: 2, method: "Log.enable" }));
    ws.send(JSON.stringify({ id: 3, method: "Page.enable" }));
    
    console.log("Navigating to http://localhost:5173/ ...");
    ws.send(JSON.stringify({
      id: 4,
      method: "Page.navigate",
      params: { url: "http://localhost:5173/" }
    }));
    
    setTimeout(() => {
      ws.send(JSON.stringify({
        id: 5,
        method: "Runtime.evaluate",
        params: { expression: "document.getElementById('root').innerHTML" }
      }));
    }, 3000);
    
    setTimeout(() => {
      console.log("Execution finished. Closing connection.");
      ws.close();
      process.exit(0);
    }, 5000);
  });
  
  ws.on("message", (message) => {
    const data = JSON.parse(message);
    
    if (data.id === 4 && data.error) {
      console.error("Navigation error:", data.error);
    }
    
    if (data.id === 5) {
      if (data.error) console.error("Evaluation error:", data.error);
      else console.log("[Root InnerHTML]:", data.result?.result?.value);
    }
    
    if (data.method === "Runtime.consoleAPICalled") {
      const args = data.params.args.map(a => a.value || a.description || JSON.stringify(a)).join(" ");
      console.log(`[Browser Console - ${data.params.type}]`, args);
    }
    
    if (data.method === "Log.entryAdded") {
      console.log(`[Browser Log - ${data.params.entry.level}]`, data.params.entry.text);
    }
    
    if (data.method === "Runtime.exceptionThrown") {
      const details = data.params.exceptionDetails;
      console.error(`[Browser Exception] ${details.text} ${details.exception ? (details.exception.description || details.exception.value) : ""}`);
    }
  });
  
  ws.on("error", (err) => {
    console.error("WebSocket Error:", err);
  });
}
