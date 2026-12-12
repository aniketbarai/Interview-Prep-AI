const express = require("express");
const {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  googleAuth,
  deleteUploadedImage,
} = require("../controllers/authController");

const { protect } = require("../middlewares/authMiddleware");
const upload = require("../middlewares/uploadMiddleware");

const router = express.Router();

/* =========================
   AUTH ROUTES
========================= */

// Register new user
router.post("/register", registerUser);

// Login user
router.post("/login", loginUser);

// Google login
router.post("/google", googleAuth);

// Get logged-in user profile (protected)
router.get("/profile", protect, getUserProfile);

// Update the logged-in user's own profile (protected)
router.patch("/profile", protect, updateUserProfile);

/* =========================
   IMAGE UPLOAD ROUTE
========================= */
router.post("/upload-image", upload.single("image"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded.",
      });
    }

    const imageUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;

    return res.status(200).json({
      success: true,
      imageUrl,
      filename: req.file.filename,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Upload failed",
      error: error.message,
    });
  }
});

router.delete("/upload-image/:filename", protect, deleteUploadedImage);

module.exports = router;
