import { Router } from "express";
import bookingsController from "./bookings.controller";
import verifyUser from "../../middleware/verifyUser";

const router = Router()

router.get("/", verifyUser(), bookingsController.handleGetUsersBookings)
router.patch("/:id/cancel", verifyUser(), bookingsController.handleBookingsUpdate)
router.post("/", verifyUser(), bookingsController.handleEventBooking)


const bookingRouter = router
export default bookingRouter