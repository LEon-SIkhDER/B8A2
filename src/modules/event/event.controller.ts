import type { NextFunction, Request, Response } from "express";
import eventServices from "./event.service";
import { AppError } from "../../utils/AppError";

const handleCreateEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.body) throw new AppError(400, "Please provide the event details.")
        const organizerId = req.user?.id
        if (!organizerId) throw new AppError(401, "Unauthorized Access")
        const result = await eventServices.createEvent(req.body, organizerId)
        res.status(201).send({
            success: true,
            message: "Event created successfully",
            data: result
        })
    } catch (error: any) {
        next(error)
    }
}

const handleGetAllEvents = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await eventServices.getAllEvents()
        res.status(200).send({
            success: true,
            message: "Events retrieved successfully",
            data: result
        })
    } catch (error: any) {
        next(error)

    }
}

const handleGetSingleEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid event ID")
        const result = await eventServices.getSingleEvent(id)

        res.status(200).send({
            success: true,
            message: "Event retrieved successfully",
            data: result
        })

    } catch (error: any) {
        next(error)

    }
}

const handleUpdateEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user?.id
        if (!req.user?.id) throw new AppError(401, "Unauthorized access")
        if (!req.body || Object.keys(req.body).length === 0) throw new AppError(400, "Please provide fields to update")
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Bad request")

        const result = await eventServices.updateEvent(id, req.body, userId)

        res.status(200).send({
            success: true,
            message: "Event updated successfully",
            data: result
        })

    } catch (error: any) {
        next(error)
    }
}

const handleDeleteEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id)) throw new AppError(400, "Bad request")
        if (!req.user?.id) throw new AppError(401, "Unauthorized access")
        if (id <= 0) throw new AppError(400, "Bad Request")
        await eventServices.deleteEvent(id, req.user.id)

        res.status(200).send({
            success: true,
            message: "Event deleted successfully",
            data: null
        })

    } catch (error: any) {
        next(error)
    }
}
const eventController = {
    handleCreateEvent,
    handleGetAllEvents,
    handleGetSingleEvent,
    handleUpdateEvent,
    handleDeleteEvent

}
export default eventController