const router = require("express").Router();
const auth = require("../middlewares/authMiddleware");
const { submitReport, getReports, markReportViewed, getMyReports, markAllReportsViewed } = require("../controllers/reportControllers");

router.post("/submit", auth, submitReport);
router.get("/all", auth, getReports);
router.get("/my", auth, getMyReports);
router.post("/view-all", auth, markAllReportsViewed);
router.post("/view/:id", auth, markReportViewed);

module.exports = router;
