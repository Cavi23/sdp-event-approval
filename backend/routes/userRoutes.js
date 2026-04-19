const router = require("express").Router();
const auth = require("../middlewares/authMiddleware");
const upload = require("../middlewares/uploadMiddleware");
const {
    submitEvent,
    myEvents,
    notifications,
    uploadPaymentPDF,
    markAsPaidOnline,
    getProfile,
    markNotificationsRead,
    updateProfilePicture,
    editEvent,
    cancelEvent,
    submitEmergencyRequest,
    getEmergencyRequests
} = require("../controllers/userControllers");

router.post("/submit", auth, upload.fields([
    { name: "organizationApproval", maxCount: 1 },
    { name: "payment", maxCount: 1 }
]), submitEvent);

router.post("/emergency", auth, submitEmergencyRequest);
router.get("/emergency", auth, getEmergencyRequests);

router.get("/events", auth, myEvents);
router.get("/notifications", auth, notifications);
router.post("/notifications/read", auth, markNotificationsRead);
router.get("/calendar-data", auth, (req, res, next) => {
    const { getCalendarData } = require("../controllers/userControllers");
    getCalendarData(req, res);
});

router.post("/upload-payment-pdf/:eventId", auth, upload.single("payment"), uploadPaymentPDF);
router.post("/pay-online/:eventId", auth, markAsPaidOnline);

router.put("/update/:id", auth, editEvent);
router.delete("/cancel/:id", auth, cancelEvent);

router.get("/profile", auth, getProfile);
router.post("/update-profile-pic", auth, upload.single("avatar"), updateProfilePicture);

module.exports = router;
