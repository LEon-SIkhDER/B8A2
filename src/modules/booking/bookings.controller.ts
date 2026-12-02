import type { NextFunction, Request, Response } from "express";
import bookingsServices from "./bookings.services";
import { AppError } from "../../utils/AppError";

const handleEventBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.body) throw new AppError(400, "Please provide your booking details")
        if (!req.user) throw new AppError(401, "Unauthorized Access")
        const result = await bookingsServices.bookTickets(req.body, req.user)
        res.status(201).send({
            success: true,
            message: "Tickets booked successfully",
            data: result
        })
    } catch (error: any) {
        next(error)
    }
}

const handleGetUsersBookings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError(401, "Invalid token")

        const result = await bookingsServices.getUsersBookings(req.user)
        res.status(200).send({
            success: true,
            message: "Bookings retrieved successfully",
            data: result
        })
    } catch (error: any) {
        next(error)
    }
}

const handleBookingsUpdate = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = Number(req.params?.id)
        if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Bad request")
        if (!req?.user?.id) throw new AppError(401, "Unauthorized Access")

        const result = await bookingsServices.updateBookingsStatus(id, req.user.id)
        res.status(200).send({
            success: true,
            message: "Booking cancelled successfully",
            data: result
        })

    } catch (error: any) {
        next(error)
    }
}

const bookingsController = {
    handleEventBooking,
    handleGetUsersBookings,
    handleBookingsUpdate
}

export default bookingsController