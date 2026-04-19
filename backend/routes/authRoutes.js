const router = require("express").Router();
const { login, signup, forgotPassword, resetPassword } = require("../controllers/authControllers");

router.post("/signup", signup);
router.post("/login", login);
router.get("/verify-email", require("../controllers/authControllers").verifyEmail);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

module.exports = router;
