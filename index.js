require("dotenv").config();
const express = require("express");
const app = express();
const cors = require("cors");
const { MongoClient, ServerApiVersion } = require("mongodb");
const port = process.env.PORT;
const { ObjectId } = require("mongodb");
const { createRemoteJWKSet, jwtVerify } = require("jose-cjs");
app.use(
  cors({
    origin: process.env.URL,
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const uri = process.env.MONGODB_URI;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationsErrors: true,
  },
});

const JWKS = createRemoteJWKSet(new URL(`${process.env.URL}/api/auth/jwks`));

const verifyToken = async (req, res, next) => {
  const authHeader = req?.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const { payload } = await jwtVerify(token, JWKS);
    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };
    next();
  } catch {
    return res.status(403).json({ message: "Forbidden" });
  }
};

const run = async () => {
  try {
    client
      .connect(() => {
        console.log("Connecting To MONGODB");
      })
      .catch(console.dir);

    const db = client.db("noore");
    const userCollections = db.collection("user");
    const perfumeCollections = db.collection("perfume");
    const cartCollections = db.collection("cart");
    const orderCollections = db.collection("order");
    const wishlistCollections = db.collection("wishlist");
    const reviewCollections = db.collection("review");
    // GET all users (Admin only)
    app.get("/api/users", verifyToken, async (req, res) => {
      try {
        // Only admin can access this route
        if (req.user.role !== "admin") {
          return res.status(403).json({
            success: false,
            message: "Access denied. Admin only.",
          });
        }

        const users = await userCollections
          .find(
            {},
            {
              projection: {
                _id: 1,
                name: 1,
                email: 1,
                role: 1,
                image: 1,
                emailVerified: 1,
                createdAt: 1,
              },
            },
          )
          .sort({ createdAt: -1 })
          .toArray();

        res.status(200).json({
          success: true,
          count: users.length,
          users,
        });
      } catch (error) {
        console.error("Fetch Users Error:", error);

        res.status(500).json({
          success: false,
          message: "Failed to fetch users.",
        });
      }
    });

    //All Users Api(users)
    // GET logged-in user's profile
    app.get("/api/profile", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;

        if (!ObjectId.isValid(userId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid user ID.",
          });
        }

        const user = await userCollections.findOne(
          { _id: new ObjectId(userId) },
          {
            projection: {
              name: 1,
              email: 1,
              image: 1,
              role: 1,
              emailVerified: 1,
              createdAt: 1,
            },
          },
        );

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "User not found.",
          });
        }

        res.status(200).json({
          success: true,
          user,
        });
      } catch (error) {
        console.error("Fetch Profile Error:", error);
        res.status(500).json({
          success: false,
          message: "Failed to fetch profile.",
        });
      }
    });

    // UPDATE logged-in user's profile
    app.patch("/api/profile", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { name } = req.body;

        if (!ObjectId.isValid(userId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid user ID.",
          });
        }

        if (typeof name !== "string" || !name.trim()) {
          return res.status(400).json({
            success: false,
            message: "Please enter your full name.",
          });
        }

        const updatedUser = await userCollections.findOneAndUpdate(
          { _id: new ObjectId(userId) },
          {
            $set: {
              name: name.trim(),
              updatedAt: new Date(),
            },
          },
          {
            returnDocument: "after",
            projection: {
              name: 1,
              email: 1,
              image: 1,
              role: 1,
              emailVerified: 1,
              createdAt: 1,
            },
          },
        );

        if (!updatedUser) {
          return res.status(404).json({
            success: false,
            message: "User not found.",
          });
        }

        res.status(200).json({
          success: true,
          message: "Profile updated successfully.",
          user: updatedUser,
        });
      } catch (error) {
        console.error("Update Profile Error:", error);
        res.status(500).json({
          success: false,
          message: "Failed to update profile.",
        });
      }
    });

    app.patch("/api/profile", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { name } = req.body;

        if (!ObjectId.isValid(userId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid user ID",
          });
        }

        if (!name || typeof name !== "string" || !name.trim()) {
          return res.status(400).json({
            success: false,
            message: "Full name is required",
          });
        }

        const updatedUser = await userCollections.findOneAndUpdate(
          { _id: new ObjectId(userId) },
          {
            $set: {
              name: name.trim(),
              updatedAt: new Date(),
            },
          },
          {
            returnDocument: "after",
            projection: {
              name: 1,
              email: 1,
              image: 1,
              role: 1,
              emailVerified: 1,
              createdAt: 1,
            },
          },
        );

        if (!updatedUser) {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }

        res.status(200).json({
          success: true,
          message: "Profile updated successfully",
          user: updatedUser,
        });
      } catch (error) {
        console.error("Update Profile Error:", error);

        res.status(500).json({
          success: false,
          message: "Failed to update profile",
        });
      }
    });
    //All Products Api

    app.get("/api/perfume", async (req, res) => {
      try {
        const result = await perfumeCollections.find({}).toArray();

        res.status(200).send({
          success: true,
          message: "Perfumes fetched successfully!",
          perfumes: result,
        });
      } catch (error) {
        console.error("Error fetching perfumes:", error);

        res.status(500).send({
          success: false,
          message: "Failed to fetch perfumes.",
        });
      }
    });

    app.get("/api/perfume/:id", async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid perfume ID.",
          });
        }

        const perfume = await perfumeCollections.findOne({
          _id: new ObjectId(id),
        });

        if (!perfume) {
          return res.status(404).send({
            success: false,
            message: "Perfume not found.",
          });
        }

        res.status(200).send({
          success: true,
          perfume,
        });
      } catch (error) {
        console.error("Fetch perfume error:", error);

        res.status(500).send({
          success: false,
          message: "Failed to fetch perfume.",
        });
      }
    });

    app.get("/api/featuredPerfume", async (req, res) => {
      try {
        const result = await perfumeCollections
          .find({})
          .sort({ createdAt: -1 })
          .limit(4)
          .toArray();

        res.status(200).send({
          success: true,
          message: "Perfumes fetched successfully!",
          perfumes: result,
        });
      } catch (error) {
        console.error("Error fetching perfumes:", error);

        res.status(500).send({
          success: false,
          message: "Failed to fetch perfumes.",
        });
      }
    });

    app.post("/api/perfume", async (req, res) => {
      try {
        const {
          name,
          category,
          price,
          oldPrice,
          stock,
          sku,
          description,
          status,
          image,
        } = req.body;

        if (
          !name ||
          !category ||
          !price ||
          stock === undefined ||
          !description ||
          !image
        ) {
          return res.status(400).send({
            success: false,
            message: "Please provide all required fields.",
          });
        }

        const productData = {
          name: name.trim(),
          category: category.trim(),
          price: Number(price),
          oldPrice: oldPrice ? Number(oldPrice) : null,
          stock: Number(stock),
          sku: sku?.trim() || null,
          description: description.trim(),
          status: status || "Active",
          image,
          createdAt: new Date(),
        };

        if (
          !Number.isFinite(productData.price) ||
          productData.price <= 0 ||
          !Number.isInteger(productData.stock) ||
          productData.stock < 0
        ) {
          return res.status(400).send({
            success: false,
            message: "Invalid price or stock.",
          });
        }

        const result = await perfumeCollections.insertOne(productData);

        res.status(201).send({
          success: true,
          message: "Product added successfully!",
          product: {
            _id: result.insertedId,
            ...productData,
          },
        });
      } catch (error) {
        console.error("Product creation error:", error);

        res.status(500).send({
          success: false,
          message: "Failed to add product.",
        });
      }
    });

    app.patch("/api/perfume/:id", async (req, res) => {
      try {
        const { id } = req.params;

        const {
          name,
          category,
          price,
          oldPrice,
          stock,
          sku,
          description,
          status,
          image,
        } = req.body;

        // Validate MongoDB ID
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid product ID.",
          });
        }

        // Prepare updated product data
        const updatedProduct = {
          name: name?.trim(),
          category: category?.trim(),
          price: Number(price),
          oldPrice: oldPrice ? Number(oldPrice) : null,
          stock: Number(stock),
          sku: sku?.trim() || null,
          description: description?.trim(),
          status: status || "Active",
          image,
          updatedAt: new Date(),
        };

        // Validate required fields
        if (
          !updatedProduct.name ||
          !updatedProduct.category ||
          !updatedProduct.description ||
          !updatedProduct.image ||
          !Number.isFinite(updatedProduct.price) ||
          updatedProduct.price <= 0 ||
          !Number.isInteger(updatedProduct.stock) ||
          updatedProduct.stock < 0 ||
          (updatedProduct.oldPrice !== null &&
            (!Number.isFinite(updatedProduct.oldPrice) ||
              updatedProduct.oldPrice < updatedProduct.price))
        ) {
          return res.status(400).send({
            success: false,
            message: "Please provide valid product information.",
          });
        }

        const result = await perfumeCollections.updateOne(
          { _id: new ObjectId(id) },
          { $set: updatedProduct },
        );

        if (result.matchedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Perfume not found.",
          });
        }

        res.status(200).send({
          success: true,
          message: "Perfume updated successfully!",
        });
      } catch (error) {
        console.error("Update perfume error:", error);

        res.status(500).send({
          success: false,
          message: "Failed to update perfume.",
        });
      }
    });

    app.delete("/api/perfume/:id", async (req, res) => {
      try {
        const { id } = req.params;

        // Validate MongoDB ID
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid perfume ID.",
          });
        }

        const result = await perfumeCollections.deleteOne({
          _id: new ObjectId(id),
        });

        // Check if perfume exists
        if (result.deletedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Perfume not found.",
          });
        }

        res.status(200).send({
          success: true,
          message: "Perfume deleted successfully!",
        });
      } catch (error) {
        console.error("Delete perfume error:", error);

        res.status(500).send({
          success: false,
          message: "Failed to delete perfume.",
        });
      }
    });
    // =================//

    // All Carts Api

    app.get("/api/cart", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;

        const cart = await cartCollections.findOne({ userId });

        if (!cart || !Array.isArray(cart.items) || !cart.items.length) {
          return res.send({
            success: true,
            items: [],
          });
        }

        const items = await Promise.all(
          cart.items.map(async (item) => {
            if (!ObjectId.isValid(item.productId)) {
              return null;
            }

            const product = await perfumeCollections.findOne({
              _id: new ObjectId(item.productId),
            });

            if (!product) return null;

            return {
              _id: product._id.toString(),
              name: product.name,
              category: product.category,
              price: Number(product.price),
              image: product.image,
              quantity: item.quantity,
            };
          }),
        );

        res.send({
          success: true,
          items: items.filter(Boolean),
        });
      } catch (error) {
        console.error("Fetch cart error:", error);

        res.status(500).send({
          success: false,
          message: "Failed to fetch cart",
        });
      }
    });

    app.post("/api/cart", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { productId } = req.body;

        if (!ObjectId.isValid(productId)) {
          return res.status(400).send({
            success: false,
            message: "Invalid product ID",
          });
        }

        const product = await perfumeCollections.findOne({
          _id: new ObjectId(productId),
        });

        if (!product) {
          return res.status(404).send({
            success: false,
            message: "Product not found",
          });
        }

        if (product.stock < 1) {
          return res.status(400).send({
            success: false,
            message: "Product is out of stock",
          });
        }

        const cart = await cartCollections.findOne({ userId });

        const existingItem = cart?.items.find(
          (item) => item.productId === productId,
        );

        if (existingItem) {
          if (existingItem.quantity >= product.stock) {
            return res.status(400).send({
              success: false,
              message: "Not enough stock available",
            });
          }

          await cartCollections.updateOne(
            { userId, "items.productId": productId },
            {
              $inc: { "items.$.quantity": 1 },
              $set: { updatedAt: new Date() },
            },
          );
        } else {
          await cartCollections.updateOne(
            { userId },
            {
              $push: {
                items: {
                  productId,
                  quantity: 1,
                },
              },
              $set: { updatedAt: new Date() },
            },
            { upsert: true },
          );
        }

        res.send({
          success: true,
          message: "Product added to cart",
        });
      } catch (error) {
        res.status(500).send({
          success: false,
          message: "Failed to add product",
        });
      }
    });

    app.patch("/api/cart/:productId", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { productId } = req.params;
        const { quantity } = req.body;

        if (!ObjectId.isValid(productId)) {
          return res.status(400).send({
            success: false,
            message: "Invalid product ID",
          });
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
          return res.status(400).send({
            success: false,
            message: "Invalid quantity",
          });
        }

        const product = await perfumeCollections.findOne({
          _id: new ObjectId(productId),
        });

        if (!product || quantity > product.stock) {
          return res.status(400).send({
            success: false,
            message: "Requested quantity is unavailable",
          });
        }

        const result = await cartCollections.updateOne(
          {
            userId,
            "items.productId": productId,
          },
          {
            $set: {
              "items.$.quantity": quantity,
              updatedAt: new Date(),
            },
          },
        );

        if (!result.matchedCount) {
          return res.status(404).send({
            success: false,
            message: "Cart item not found",
          });
        }

        res.send({
          success: true,
          message: "Cart updated",
        });
      } catch (error) {
        res.status(500).send({
          success: false,
          message: "Failed to update cart",
        });
      }
    });

    app.delete("/api/cart/:productId", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { productId } = req.params;

        if (!ObjectId.isValid(productId)) {
          return res.status(400).send({
            success: false,
            message: "Invalid product ID",
          });
        }

        const result = await cartCollections.updateOne(
          { userId },
          {
            $pull: {
              items: { productId },
            },
          },
        );

        // modifiedCount === 1 only when an item was actually pulled
        if (!result.modifiedCount) {
          return res.status(404).send({
            success: false,
            message: "Cart item not found",
          });
        }

        res.send({
          success: true,
          message: "Product removed from cart",
        });
      } catch (error) {
        res.status(500).send({
          success: false,
          message: "Failed to remove product",
        });
      }
    });
    // ========================//

    // All Orders Api
    await orderCollections.createIndex({ orderNumber: 1 }, { unique: true });
    await orderCollections.createIndex({ userId: 1, createdAt: -1 });

    app.get("/api/order", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const role = req.user.role?.toLowerCase();
        // Admin sees all orders; other users see only their orders
        const filter = role === "admin" ? {} : { userId: userId };

        const orders = await orderCollections
          .find(filter)
          .sort({ createdAt: -1 })
          .toArray();

        res.status(200).send({
          success: true,
          count: orders.length,
          orders,
        });
      } catch (error) {
        console.error("Orders Fetch Error:", error);

        res.status(500).send({
          success: false,
          message: "Failed to fetch orders.",
        });
      }
    });

    const DELIVERY_CHARGE = 0; // Configure your delivery charge later

    app.post("/api/order", verifyToken, async (req, res) => {
      try {
        const userId = req.user?.id;

        if (!userId) {
          return res.status(401).send({
            success: false,
            message: "User authentication required.",
          });
        }
        const { customer, shippingAddress } = req.body ?? {};

        // --- Type-safe validation (trim first, then check non-empty) ---
        if (
          !customer ||
          typeof customer !== "object" ||
          Array.isArray(customer) ||
          !shippingAddress ||
          typeof shippingAddress !== "object" ||
          Array.isArray(shippingAddress)
        ) {
          return res.status(400).send({
            success: false,
            message: "Please provide all required customer information.",
          });
        }

        const name =
          typeof customer.name === "string" ? customer.name.trim() : "";
        const phone =
          typeof customer.phone === "string" ? customer.phone.trim() : "";
        const address =
          typeof shippingAddress.address === "string"
            ? shippingAddress.address.trim()
            : "";
        const city =
          typeof shippingAddress.city === "string"
            ? shippingAddress.city.trim()
            : "";

        if (!name || !phone || !address || !city) {
          return res.status(400).send({
            success: false,
            message: "Please provide all required customer information.",
          });
        }

        // Optional fields: only trim strings, ignore anything else
        const str = (v) => (typeof v === "string" ? v.trim() : "");

        // Get cart from MongoDB
        const cart = await cartCollections.findOne({ userId });

        if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
          return res.status(400).send({
            success: false,
            message: "Your cart is empty.",
          });
        }

        // Aggregate quantity per product (don't trust duplicate lines / raw cart data)
        const qtyByProduct = new Map();
        for (const item of cart.items) {
          const productId = String(item?.productId ?? "");
          const quantity = Number(item?.quantity);

          if (!ObjectId.isValid(productId)) {
            return res.status(400).send({
              success: false,
              message: "Invalid product ID in cart.",
            });
          }
          if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).send({
              success: false,
              message: "Invalid product quantity.",
            });
          }

          qtyByProduct.set(
            productId,
            (qtyByProduct.get(productId) ?? 0) + quantity,
          );
        }

        const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

        // Build order items from real product data + reserve stock atomically
        const orderItems = [];
        const reserved = []; // for compensating rollback

        const rollbackStock = async () => {
          for (const r of reserved) {
            try {
              await perfumeCollections.updateOne(
                { _id: r._id },
                { $inc: { stock: r.quantity } },
              );
            } catch (e) {
              console.error("Stock rollback failed:", e);
            }
          }
        };

        try {
          for (const [productId, quantity] of qtyByProduct) {
            const _id = new ObjectId(productId);

            const product = await perfumeCollections.findOne({ _id });

            if (!product) {
              const err = new Error(`${productId} was not found.`);
              err.status = 404;
              throw err;
            }

            const price = Number(product.price);
            if (!Number.isFinite(price) || price <= 0) {
              const err = new Error("Invalid product price.");
              err.status = 400;
              throw err;
            }

            // Atomic stock reservation when stock is configured as a number
            if (Number.isFinite(Number(product.stock))) {
              const reservedProduct = await perfumeCollections.findOneAndUpdate(
                { _id, stock: { $gte: quantity } },
                { $inc: { stock: -quantity } },
                { returnDocument: "before" },
              );

              if (!reservedProduct) {
                const err = new Error(
                  `${product.name} does not have enough stock.`,
                );
                err.status = 400;
                throw err;
              }

              reserved.push({ _id, quantity });
            }

            orderItems.push({
              productId: product._id,
              name: product.name,
              image: product.image,
              price,
              quantity,
              subtotal: round2(price * quantity),
            });
          }
        } catch (err) {
          await rollbackStock(); // release reserved stock
          throw err;
        }

        // Calculate order total (rounded to 2dp)
        const subtotal = round2(orderItems.reduce((t, i) => t + i.subtotal, 0));
        const total = round2(subtotal + DELIVERY_CHARGE);

        const orderBase = {
          userId,
          customer: {
            name,
            phone,
            email: str(customer.email),
          },
          shippingAddress: {
            address,
            area: str(shippingAddress.area),
            city,
            postalCode: str(shippingAddress.postalCode),
          },
          items: orderItems,
          subtotal,
          deliveryCharge: DELIVERY_CHARGE,
          total,
          paymentMethod: "Cash on Delivery",
          paymentStatus: "Unpaid",
          orderStatus: "Pending",
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        // Generate order number + retry on the unique-index collision
        let result = null;
        let orderNumber = null;
        const MAX_ATTEMPTS = 5;

        try {
          for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            orderNumber = `NOO-${Date.now()}-${Math.floor(
              1000 + Math.random() * 9000,
            )}`;
            try {
              result = await orderCollections.insertOne({
                ...orderBase,
                orderNumber,
              }); // correct collection
              break;
            } catch (err) {
              if (err.code === 11000 && attempt < MAX_ATTEMPTS - 1) continue;
              throw err;
            }
          }
        } catch (err) {
          await rollbackStock(); // order failed -> release reserved stock
          throw err;
        }

        // Clear cart safely (empty items; don't delete doc; don't touch other data)
        try {
          await cartCollections.updateOne(
            { userId },
            { $set: { items: [], updatedAt: new Date() } },
          );
        } catch (err) {
          // best-effort compensation without a transaction
          console.error("Cart clear failed, rolling back order:", err);
          try {
            await orderCollections.deleteOne({ _id: result.insertedId });
          } catch (e) {
            console.error("Order rollback failed:", e);
          }
          await rollbackStock();
          throw err;
        }

        return res.status(201).send({
          success: true,
          message: "Your order has been placed successfully.",
          orderId: result.insertedId,
          orderNumber,
          total,
        });
      } catch (error) {
        console.error("Order creation error:", error); // log server-side

        const status = Number.isInteger(error.status) ? error.status : 500;
        return res.status(status).send({
          success: false,
          // don't leak internals on 500
          message: status === 500 ? "Failed to place order." : error.message,
        });
      }
    });

    app.patch("/api/order/:id", verifyToken, async (req, res) => {
      try {
        const { id } = req.params;
        const { orderStatus, customer, shippingAddress } = req.body;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid order ID.",
          });
        }

        const existingOrder = await orderCollections.findOne({
          _id: new ObjectId(id),
        });

        if (!existingOrder) {
          return res.status(404).send({
            success: false,
            message: "Order not found.",
          });
        }

        const isAdmin = req.user.role === "admin";
        const isOwner = existingOrder.userId === req.user.id;

        if (!isAdmin && !isOwner) {
          return res.status(403).send({
            success: false,
            message: "You are not authorized to update this order.",
          });
        }

        const updateData = {};

        // Admin can update order status
        if (orderStatus !== undefined) {
          if (!isAdmin) {
            return res.status(403).send({
              success: false,
              message: "Only admins can update order status.",
            });
          }

          const allowedStatuses = [
            "Pending",
            "Confirmed",
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled",
          ];

          if (!allowedStatuses.includes(orderStatus)) {
            return res.status(400).send({
              success: false,
              message: "Invalid order status.",
            });
          }

          updateData.orderStatus = orderStatus;
        }

        // Customer information and shipping address updates
        if (customer !== undefined || shippingAddress !== undefined) {
          // Customers can only edit pending orders
          if (!isAdmin && existingOrder.orderStatus !== "Pending") {
            return res.status(400).send({
              success: false,
              message: "Only pending orders can be edited.",
            });
          }

          if (customer !== undefined) {
            if (
              !customer ||
              typeof customer.name !== "string" ||
              typeof customer.phone !== "string" ||
              !customer.name.trim() ||
              !customer.phone.trim()
            ) {
              return res.status(400).send({
                success: false,
                message: "Invalid customer information.",
              });
            }

            updateData.customer = {
              ...existingOrder.customer,
              name: customer.name.trim(),
              phone: customer.phone.trim(),
            };
          }

          if (shippingAddress !== undefined) {
            if (
              !shippingAddress ||
              typeof shippingAddress !== "object" ||
              Array.isArray(shippingAddress) ||
              typeof shippingAddress.address !== "string" ||
              typeof shippingAddress.area !== "string" ||
              typeof shippingAddress.city !== "string" ||
              typeof shippingAddress.postalCode !== "string" ||
              !shippingAddress.address.trim() ||
              !shippingAddress.area.trim() ||
              !shippingAddress.city.trim() ||
              !shippingAddress.postalCode.trim()
            ) {
              return res.status(400).send({
                success: false,
                message: "Invalid shipping address.",
              });
            }

            updateData.shippingAddress = {
              address: shippingAddress.address.trim(),
              area: shippingAddress.area.trim(),
              city: shippingAddress.city.trim(),
              postalCode: shippingAddress.postalCode.trim(),
            };
          }
        }

        if (Object.keys(updateData).length === 0) {
          return res.status(400).send({
            success: false,
            message: "No valid fields provided.",
          });
        }

        updateData.updatedAt = new Date();

        await orderCollections.updateOne(
          { _id: new ObjectId(id) },
          { $set: updateData },
        );

        const updatedOrder = await orderCollections.findOne({
          _id: new ObjectId(id),
        });

        return res.status(200).send({
          success: true,
          message: "Order updated successfully.",
          order: updatedOrder,
        });
      } catch (error) {
        console.error("Update Order Error:", error);

        return res.status(500).send({
          success: false,
          message: "Failed to update order.",
        });
      }
    });

    // All Wishlist Api

    await wishlistCollections.createIndex({ userId: 1 }, { unique: true });

    app.get("/api/wishlist", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;

        const wishlist = await wishlistCollections.findOne({ userId });

        if (!wishlist || !Array.isArray(wishlist.items)) {
          return res.status(200).send({
            success: true,
            count: 0,
            wishlist: [],
          });
        }

        const products = await Promise.all(
          wishlist.items.map(async (productId) => {
            if (!ObjectId.isValid(productId)) return null;

            const product = await perfumeCollections.findOne({
              _id: new ObjectId(productId),
            });

            if (!product) return null;

            return {
              _id: product._id.toString(),
              name: product.name,
              category: product.category,
              price: Number(product.price),
              oldPrice: product.oldPrice ? Number(product.oldPrice) : null,
              image: product.image,
              stock: product.stock,
              status: product.status,
            };
          }),
        );

        const validProducts = products.filter(Boolean);

        res.status(200).send({
          success: true,
          count: validProducts.length,
          wishlist: validProducts,
        });
      } catch (error) {
        console.error("Fetch Wishlist Error:", error);

        res.status(500).send({
          success: false,
          message: "Failed to fetch wishlist.",
        });
      }
    });

    app.post("/api/wishlist/:productId", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { productId } = req.params;

        if (!ObjectId.isValid(productId)) {
          return res.status(400).send({
            success: false,
            message: "Invalid product ID.",
          });
        }

        const product = await perfumeCollections.findOne({
          _id: new ObjectId(productId),
        });

        if (!product) {
          return res.status(404).send({
            success: false,
            message: "Product not found.",
          });
        }

        const result = await wishlistCollections.updateOne(
          { userId },
          {
            $addToSet: {
              items: productId,
            },
            $set: {
              updatedAt: new Date(),
            },
            $setOnInsert: {
              createdAt: new Date(),
            },
          },
          { upsert: true },
        );

        res.status(200).send({
          success: true,
          message: result.modifiedCount
            ? "Product added to wishlist."
            : "Product is already in your wishlist.",
        });
      } catch (error) {
        console.error("Add Wishlist Error:", error);

        res.status(500).send({
          success: false,
          message: "Failed to add product to wishlist.",
        });
      }
    });

    app.delete("/api/wishlist/:productId", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { productId } = req.params;

        if (!ObjectId.isValid(productId)) {
          return res.status(400).send({
            success: false,
            message: "Invalid product ID.",
          });
        }

        const result = await wishlistCollections.updateOne(
          { userId },
          {
            $pull: {
              items: productId,
            },
            $set: {
              updatedAt: new Date(),
            },
          },
        );

        if (!result.modifiedCount) {
          return res.status(404).send({
            success: false,
            message: "Product not found in wishlist.",
          });
        }

        res.status(200).send({
          success: true,
          message: "Product removed from wishlist.",
        });
      } catch (error) {
        console.error("Remove Wishlist Error:", error);

        res.status(500).send({
          success: false,
          message: "Failed to remove product from wishlist.",
        });
      }
    });

    // All review Api

    await reviewCollections.createIndex(
      { userId: 1, productId: 1 },
      { unique: true },
    );

    // Only Admin Can Access

    app.get("/api/admin/reviews", verifyToken, async (req, res) => {
      try {
        // Only admin can access
        if (req.user.role !== "admin") {
          return res.status(403).json({
            success: false,
            message: "Access denied",
          });
        }

        const reviews = await reviewCollections
          .aggregate([
            {
              $sort: { createdAt: -1 },
            },
            {
              $lookup: {
                from: "perfume",
                localField: "productId",
                foreignField: "_id",
                as: "product",
              },
            },
            {
              $unwind: {
                path: "$product",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                userId: 1,
                userName: 1,
                userImage: 1,
                productId: 1,
                rating: 1,
                comment: 1,
                verifiedPurchase: 1,
                createdAt: 1,
                updatedAt: 1,
                productName: "$product.name",
                productImage: "$product.image",
              },
            },
          ])
          .toArray();

        return res.status(200).json({
          success: true,
          count: reviews.length,
          reviews,
        });
      } catch (error) {
        console.error("Admin Reviews Error:", error);

        return res.status(500).json({
          success: false,
          message: "Failed to fetch reviews",
        });
      }
    });

    app.get("/api/reviews/:productId", async (req, res) => {
      try {
        const { productId } = req.params;

        if (!ObjectId.isValid(productId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid product ID",
          });
        }

        const reviews = await reviewCollections
          .find({ productId: new ObjectId(productId) })
          .sort({ createdAt: -1 })
          .toArray();

        const summary = await reviewCollections
          .aggregate([
            { $match: { productId: new ObjectId(productId) } },
            {
              $group: {
                _id: null,
                averageRating: { $avg: "$rating" },
                totalReviews: { $sum: 1 },
              },
            },
          ])
          .toArray();

        res.status(200).json({
          success: true,
          reviews,
          averageRating: summary[0]?.averageRating || 0,
          totalReviews: summary[0]?.totalReviews || 0,
        });
      } catch (error) {
        console.error("Get Reviews Error:", error);

        res.status(500).json({
          success: false,
          message: "Failed to fetch reviews",
        });
      }
    });

    app.post("/api/reviews/:productId", verifyToken, async (req, res) => {
      try {
        const { productId } = req.params;
        const { rating, comment } = req.body;
        const userId = req.user.id;

        // Validate product ID
        if (!ObjectId.isValid(productId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid product ID",
          });
        }

        // Validate rating
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
          return res.status(400).json({
            success: false,
            message: "Rating must be between 1 and 5",
          });
        }

        // Validate comment
        if (
          typeof comment !== "string" ||
          !comment.trim() ||
          comment.trim().length > 1000
        ) {
          return res.status(400).json({
            success: false,
            message: "Review must contain 1–1000 characters",
          });
        }

        // Check whether product exists
        const product = await perfumeCollections.findOne({
          _id: new ObjectId(productId),
        });

        if (!product) {
          return res.status(404).json({
            success: false,
            message: "Product not found",
          });
        }

        // Check whether user has received this product
        const deliveredOrder = await orderCollections.findOne({
          userId,
          orderStatus: "Delivered",
          "items.productId": {
            $in: [productId, new ObjectId(productId)],
          },
        });

        if (!deliveredOrder) {
          return res.status(403).json({
            success: false,
            message: "You can only review products you have received.",
          });
        }

        // Get user information
        const user = await userCollections.findOne({
          _id: new ObjectId(userId),
        });

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }

        // Create review
        const newReview = {
          userId,
          productId: new ObjectId(productId),
          userName: user.name || "Customer",
          userImage: user.image || "",
          rating,
          comment: comment.trim(),
          verifiedPurchase: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        await reviewCollections.insertOne(newReview);

        return res.status(201).json({
          success: true,
          message: "Review submitted successfully",
          review: newReview,
        });
      } catch (error) {
        if (error.code === 11000) {
          return res.status(409).json({
            success: false,
            message: "You have already reviewed this product",
          });
        }

        console.error("Create Review Error:", error);

        return res.status(500).json({
          success: false,
          message: "Failed to submit review",
        });
      }
    });

    app.patch("/api/reviews/:reviewId", verifyToken, async (req, res) => {
      try {
        const { reviewId } = req.params;
        const { rating, comment } = req.body;

        if (!ObjectId.isValid(reviewId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid review ID",
          });
        }

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
          return res.status(400).json({
            success: false,
            message: "Rating must be between 1 and 5",
          });
        }

        if (
          typeof comment !== "string" ||
          !comment.trim() ||
          comment.trim().length > 1000
        ) {
          return res.status(400).json({
            success: false,
            message: "Review must contain 1–1000 characters",
          });
        }

        const filter = {
          _id: new ObjectId(reviewId),
          ...(req.user.role === "admin" ? {} : { userId: req.user.id }),
        };

        const result = await reviewCollections.updateOne(filter, {
          $set: {
            rating,
            comment: comment.trim(),
            updatedAt: new Date(),
          },
        });

        if (result.matchedCount === 0) {
          return res.status(404).json({
            success: false,
            message: "Review not found or unauthorized",
          });
        }

        res.status(200).json({
          success: true,
          message: "Review updated successfully",
        });
      } catch (error) {
        console.error("Update Review Error:", error);

        res.status(500).json({
          success: false,
          message: "Failed to update review",
        });
      }
    });

    app.delete("/api/reviews/:reviewId", verifyToken, async (req, res) => {
      try {
        const { reviewId } = req.params;

        if (!ObjectId.isValid(reviewId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid review ID",
          });
        }

        const filter = {
          _id: new ObjectId(reviewId),
          ...(req.user.role === "admin" ? {} : { userId: req.user.id }),
        };

        const result = await reviewCollections.deleteOne(filter);

        if (result.deletedCount === 0) {
          return res.status(404).json({
            success: false,
            message: "Review not found or unauthorized",
          });
        }

        res.status(200).json({
          success: true,
          message: "Review deleted successfully",
        });
      } catch (error) {
        console.error("Delete Review Error:", error);

        res.status(500).json({
          success: false,
          message: "Failed to delete review",
        });
      }
    });

    // await client.db("admin").command({ ping: 1 });
    // console.log(
    //   "Pinged your deployment.You successfully connected to MongoDB!",
    // );
  } finally {
    // await client.close();
  }
};
// only start listening after MongoDB is connected and routes are registered
run()
  .then(() => {
    app.listen(port, () => {
      console.log(`Noore Server is Running On ${port}`);
    });
  })
  .catch((error) => {
    console.dir(error);
    process.exit(1);
  });
