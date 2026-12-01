import { Router } from "express";
import eventController from "./event.controller";
import verifyUser from "../../middleware/verifyUser";

const router = Router()

router.get("/", eventController.handleGetAllEvents)
router.get("/:id", eventController.handleGetSingleEvent)
router.patch("/:id", verifyUser(["organizer"]), eventController.handleUpdateEvent)
router.post("/", verifyUser(["organizer"]), eventController.handleCreateEvent)
router.delete("/:id", verifyUser(["organizer"]), eventController.handleDeleteEvent)

const eventRouter = router

export default eventRouter