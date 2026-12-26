const express = require("express");
const cors = require("cors");
require("dotenv").config();

const errorHandler = require("./middlewares/errorHandler");
const dbConnect = require("./db/connect");
const adminQuestionRoutes = require("./routes/admin/question");

const app = express();

const allowedOrigins = [
  "http://localhost:3030",
  "http://127.0.0.1:3030",
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
];

app.use(
  cors({
    origin: allowedOrigins,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/admin/questions", adminQuestionRoutes);
app.use("/api", require("./routes"));

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || process.env.MONGO_URL;

const startServer = async () => {
  if (!MONGO_URI) {
    console.error("Missing MONGO_URI in environment variables.");
    process.exit(1);
  }
  await dbConnect(MONGO_URI);
  app.listen(PORT, () => {
    console.log("Server Running on Port", PORT);
  });
};

startServer();