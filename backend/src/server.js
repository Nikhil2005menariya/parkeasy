const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

const http = require("http");
const app = require("./app");
const connectDB = require("./config/db");
const { initSocket } = require("./socket");

const PORT = process.env.PORT || 5001;

connectDB();

const server = http.createServer(app);

// Initialize Socket.IO
initSocket(server);

server.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});
