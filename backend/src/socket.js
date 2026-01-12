let io;

exports.initSocket = (httpServer) => {
  io = require("socket.io")(httpServer, {
    cors: {
      origin: "*", // frontend later
    },
  });

  io.on("connection", (socket) => {
    console.log("Socket connected:", socket.id);

    socket.on("joinLocation", (locationId) => {
      socket.join(locationId);
      console.log(`Socket ${socket.id} joined location ${locationId}`);
    });

    socket.on("disconnect", () => {
      console.log("Socket disconnected:", socket.id);
    });
  });

  return io;
};

exports.getIO = () => {
  if (!io) {
    throw new Error("Socket.io not initialized");
  }
  return io;
};
