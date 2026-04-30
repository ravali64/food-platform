/**
 * Socket.io event handlers
 * Manages real-time: order updates, courier GPS tracking
 */

module.exports = (io) => {
  const courierSockets = new Map();

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('JOIN_CUSTOMER_ROOM', ({ userId }) => {
      socket.join(`customer_${userId}`);
    });

    socket.on('JOIN_ORDER_ROOM', ({ orderId }) => {
      socket.join(`order_${orderId}`);
    });

    socket.on('JOIN_RESTAURANT_ROOM', ({ restaurantId }) => {
      socket.join(`restaurant_${restaurantId}`);
    });

    socket.on('COURIER_CONNECT', ({ courierId }) => {
      courierSockets.set(courierId, socket.id);
      socket.courierId = courierId;
    });

    socket.on('COURIER_LOCATION_UPDATE', async ({ orderId, courierId, coordinates }) => {
      io.to(`order_${orderId}`).emit('LOCATION_UPDATE', {
        orderId, courierId, coordinates, timestamp: new Date(),
      });
      const Order = require('../models/Order');
      Order.findByIdAndUpdate(orderId, {
        courierLocation: { type: 'Point', coordinates, updatedAt: new Date() },
      }).catch(() => {});
    });

    socket.on('START_COURIER_SIMULATION', ({ orderId, startCoords, endCoords }) => {
      const steps = 20;
      let step = 0;
      const interval = setInterval(() => {
        if (step >= steps) {
          clearInterval(interval);
          io.to(`order_${orderId}`).emit('COURIER_ARRIVED', { orderId });
          return;
        }
        const progress = step / steps;
        const lng = startCoords[0] + (endCoords[0] - startCoords[0]) * progress;
        const lat = startCoords[1] + (endCoords[1] - startCoords[1]) * progress;
        io.to(`order_${orderId}`).emit('LOCATION_UPDATE', {
          orderId, coordinates: [lng, lat], timestamp: new Date(), simulatedStep: step,
        });
        step++;
      }, 3000);
      socket.on('disconnect', () => clearInterval(interval));
    });

    socket.on('ORDER_MESSAGE', ({ orderId, message, from }) => {
      io.to(`order_${orderId}`).emit('ORDER_MESSAGE', { orderId, message, from, timestamp: new Date() });
    });

    socket.on('disconnect', () => {
      if (socket.courierId) courierSockets.delete(socket.courierId);
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};
