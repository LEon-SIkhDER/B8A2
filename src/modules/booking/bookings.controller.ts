import type { Request, Response } from "express";
import bookingsServices from "./bookings.services";
import sendError from "../../utils/sendError";

const handleEventBooking = async (req: Request, res: Response) => {
    try {
        if (!req.body) sendError(400, "Please provide your booking details")
        if (!req.user) return sendError(401, "Unauthorized Access")
        const result = await bookingsServices.bookTickets(req.body, req.user)
        res.status(201).send({
            success: true,
            message: "Tickets booked successfully",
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

const handleGetUsersBookings = async (req: Request, res: Response) => {
    try {
        if (!req.user) return sendError(401, "Invalid token")

        const result = await bookingsServices.getUsersBookings(req.user)
        res.status(200).send({
            success: true,
            message: "Bookings retrieved successfully",
            data: result
        })
    } catch (error: any) {
        res.status(error.status || 500).send({
            success: false,
            status: error.status || 500,
            message: error.message || 'Internal server error'
        })
    }
}

const handleBookingsUpdate = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params?.id)
        if (!Number.isInteger(id) || id <= 0) sendError(400, "Bad request")
        if (!req?.user?.id) return sendError(401, "Unauthorized Access")

        const result = await bookingsServices.updateBookingsStatus(id, req.user.id)
        res.status(200).send({
            success: true,
            message: "Booking cancelled successfully",
            data: result
        })

    } catch (error: any) {
        res.status(error.status || 500).send({
            success: false,
            status: error.status || 500,
            message: error.message || "Internal server error"
        })

    }
}

const bookingsController = {
    handleEventBooking,
    handleGetUsersBookings,
    handleBookingsUpdate
}

export default bookingsController