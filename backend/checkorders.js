const mongoose = require('mongoose'); 
require('dotenv').config(); 
mongoose.connect(process.env.MONGO_URI).then(async () =
const Order = require('./models/Order'); 
const orders = await Order.find({}).select('status restaurant orderNumber'); 
console.log('Total orders:', orders.length); 
orders.forEach(o =, o.status, o.restaurant)); 
process.exit(0); 
}); 
