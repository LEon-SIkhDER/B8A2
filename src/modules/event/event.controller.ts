import type { NextFunction, Request, Response } from "express";
import eventServices from "./event.service";
import sendError from "../../utils/sendError";
import { pool } from "../../database/database";
import authServices from "../auth/auth.service";

const handleCreateEvent = async (req: Request, res: Response) => {
    try {
        if (!req.body) sendError(400, "Please provide the event details.")
        const organizerId = req.user?.id
        if (!organizerId) sendError(401, "Unauthorized Access")
        const result = await eventServices.createEvent(req.body, organizerId)
        res.status(201).send({
            success: true,
            message: "Event created successfully",
            data: result
        })
    } catch (error: any) {
        res.status(error.status || 500).send({
            success: false,
            status: error.status || 500,
            message: error.message || "Internal server error",
            error
        })

    }
}

const handleGetAllEvents = async (req: Request, res: Response) => {
    try {
        const result = await eventServices.getAllEvents()
        res.status(200).send({
            success: true,
            message: "Events retrieved successfully",
            data: result
        })
    } catch (error: any) {
        res.status(error.status || 500).send({
            success: false,
            status: error.status || 500,
            message: error.message || "Internal server error",
            error
        })

    }
}

const handleGetSingleEvent = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) sendError(400, "Invalid event ID")
        const result = await eventServices.getSingleEvent(id)

        res.status(200).send({
            success: true,
            message: "Event retrieved successfully",
            data: result
        })

    } catch (error: any) {
        res.status(error.status || 500).send({
            success: false,
            status: error.status || 500,
            message: error.message || "Internal server error",
            error
        })

    }
}

const handleUpdateEvent = async (req: Request, res: Response) => {
    try {
        const userId = req.user?.id
        if (!req.user?.id) sendError(401, "Unauthorized access")
        if (!req.body || Object.keys(req.body).length === 0) sendError(400, "Please provide fields to update")
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) sendError(400, "Bad request")

        const result = await eventServices.updateEvent(id, req.body, userId)

        res.status(200).send({
            success: true,
            message: "Event updated successfully",
            data: result
        })

    } catch (error: any) {
        res.status(error.status || 500).send({
            success: false,
            status: error.status || 500,
            message: error.message || "Internal server error",
            error
        })

    }
}

const handleDeleteEvent = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id)) sendError(400, "Bad request")
        if (!req.user?.id) return sendError(401, "Unauthorized access")
        if (id <= 0) sendError(404, "Not Found")
        await eventServices.deleteEvent(id, req.user.id)

        res.status(200).send({
            success: true,
            message: "Event deleted successfully",
            data: null
        })

    } catch (error: any) {
        res.status(error.status || 500).send({
            success: false,
            message: error.message || "Internal server error",
            status: error.status || 500,
            error
        })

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