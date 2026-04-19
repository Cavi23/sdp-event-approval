const router = require("express").Router();
const auth = require("../middlewares/authMiddleware");
const role = require("../middlewares/roleMiddleware");
const { 
  allEvents, approve, reject, requirePayment, updateFeedback, 
  getAuditLogs, allEmergencyRequests, reviewEmergencyRequest,
  getMonthlyReport, getYearlyReport,
  blockDate, getBlockedDates, unblockDate, updateBlockDate,
  getAllUsers, updateUserRole
} = require("../controllers/adminControllers");

router.get("/events", auth, role("admin"), allEvents);
router.post("/approve/:id", auth, role("admin"), approve);
router.post("/reject/:id", auth, role("admin"), reject);
router.post("/require-payment/:id", auth, role("admin"), requirePayment);
router.post("/update-feedback/:id", auth, role("admin"), updateFeedback);
router.get("/audit-logs", auth, role("admin"), getAuditLogs);
router.get("/emergency-requests", auth, role("admin"), allEmergencyRequests);
router.post("/emergency-review/:id", auth, role("admin"), reviewEmergencyRequest);
router.get("/reports/monthly", auth, role("admin"), getMonthlyReport);
router.get("/reports/yearly", auth, role("admin"), getYearlyReport);
router.post("/block-date", auth, role("admin"), blockDate);
router.get("/blocked-dates", auth, role("admin"), getBlockedDates);
router.put("/block-date/:id", auth, role("admin"), updateBlockDate);
router.delete("/block-date/:id", auth, role("admin"), unblockDate);
router.get("/users", auth, role("admin"), getAllUsers);
router.post("/update-role/:id", auth, role("admin"), updateUserRole);

module.exports = router;
