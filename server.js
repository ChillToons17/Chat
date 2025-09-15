const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

// Memoria temporal
const users = {};
const privateChats = {};
const reportedChats = [];

// Conexión WebSocket
io.on("connection", (socket) => {
  let username = null;

  socket.on("setUser", (name) => {
    username = name;
    users[socket.id] = username;
    io.emit("system", `${username} se ha unido`);
  });

  // Chat global
  socket.on("message", (msg) => {
    io.emit("message", { user: username, text: msg });
  });

  // Chat privado
  socket.on("privateMessage", ({ to, text }) => {
    const key = [username, to].sort().join("-");
    if (!privateChats[key]) privateChats[key] = [];
    privateChats[key].push({ from: username, text });

    for (const [id, s] of io.sockets.sockets) {
      if (s.id === socket.id || users[s.id] === to) {
        s.emit("privateMessage", { from: username, to, text });
      }
    }
  });

  // Reportar chat
  socket.on("reportChat", ({ chatId }) => {
    reportedChats.push(chatId);
  });

  // Admin: ver chats reportados
  socket.on("adminRequest", () => {
    if (username === "ZeydraBS") {
      socket.emit("adminData", { privateChats, reportedChats });
    }
  });

  socket.on("disconnect", () => {
    io.emit("system", `${username} ha salido`);
    delete users[socket.id];
  });
});

server.listen(PORT, () => {
  console.log(`Servidor escuchando en puerto ${PORT}`);
});