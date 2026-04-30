import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

let socket = null;

export const getSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, { autoConnect: false, transports: ['websocket'] });
  }
  return socket;
};

export const connectSocket = (userId) => {
  const s = getSocket();
  if (!s.connected) s.connect();
  s.emit('JOIN_CUSTOMER_ROOM', { userId });
  return s;
};

export const joinOrderRoom = (orderId) => {
  getSocket().emit('JOIN_ORDER_ROOM', { orderId });
};

export const joinRestaurantRoom = (restaurantId) => {
  getSocket().emit('JOIN_RESTAURANT_ROOM', { restaurantId });
};

export const startCourierSimulation = (orderId, startCoords, endCoords) => {
  getSocket().emit('START_COURIER_SIMULATION', { orderId, startCoords, endCoords });
};

export const disconnectSocket = () => {
  if (socket) { socket.disconnect(); socket = null; }
};
