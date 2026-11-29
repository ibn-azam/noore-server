require("dotenv").config();
const express = require("express");
const app = express();
const cors = require("cors");
const { MongoClient, ServerApiVersion } = require("mongodb");
const port = process.env.PORT;
const { ObjectId } = require("mongodb");
app.use(
  cors({
    origin: process.env.URL,
    credentials: true,
  }),
);
app.use(express.json());

const uri = process.env.MONGODB_URI;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationsErrors: true,
  },
});

const run = async () => {
  try {
    await client.connect();

    const db = client.db("noore");
    const userCollections = db.collection("user");
    const perfumeCollections = db.collection("perfume");
    const cartCollections = db.collection("cart");

    app.get("/api/user", async (req, res) => {
      const cursor = userCollections.find();
      const result = await cursor.toArray();
      res.send(result);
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
    const TEST_USER_ID = "noore-test-user";
    app.get("/api/cart", async (req, res) => {
      try {
        const userId = TEST_USER_ID;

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

    app.post("/api/cart", async (req, res) => {
      try {
        const userId = TEST_USER_ID;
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

    app.patch("/api/cart/:productId", async (req, res) => {
      try {
        const userId = TEST_USER_ID;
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

    app.delete("/api/cart/:productId", async (req, res) => {
      try {
        const userId = TEST_USER_ID;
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

    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment.You successfully connected to MongoDB!",
    );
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
