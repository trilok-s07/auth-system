import app from "./app";
import { ENV } from "./config/env";
import connectDB from "./config/db";

const PORT = ENV.PORT;

(async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("❌ Failed to start server: ", err);
    process.exit(1);
  }
})();
