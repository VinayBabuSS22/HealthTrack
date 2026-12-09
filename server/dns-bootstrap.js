
const dns = require("node:dns");

// Configure the working Reliance DNS resolver before loading the app.
dns.setServers(["2405:201:c01d:7a::c0a8:1d01"]);

console.log("[DNS] Custom DNS resolver configured.");
