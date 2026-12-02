import { pool } from "../../database/database"
import { AppError } from "../../utils/AppError";
import type { IEvent, IEventData } from "./event.interface"

const createEvent = async (eventData: IEventData, organizerId: number) => {
    const { title, description, category, date, location, total_seats, price } = eventData
    if (!title || !description || !category || !date || !location || total_seats == null || price == null) throw new AppError(400, "All event fields are required.");
    if (total_seats <= 0) throw new AppError(400, "Total seats must be greater than zero")
    if (typeof price !== "number" || price < 0) throw new AppError(400, "Price must be 0 or greater");

    const result = await pool.query(`
            INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
            VALUES($1, $2, $3, $4, $5, $6, $6, $7, $8)
            RETURNING *
        `, [title, description, category, date, location, total_seats, price, organizerId])

    return result.rows[0]
}

const getAllEvents = async () => {
    const result = await pool.query(`
            SELECT * FROM events
            ORDER BY created_at DESC
            `)
    return result.rows

}

const getSingleEvent = async (id: number) => {
    const result = await pool.query(` 
        SELECT * FROM events
        WHERE id = $1
    `, [id])
    if (result.rowCount === 0) throw new AppError(404, "Event not found")
    const event = result.rows[0]
    const organizerData = await pool.query(`
        SELECT id, name, email from users
        WHERE id = $1
    `, [event.organizer_id])
    const organizer = organizerData.rows[0]
    event.organizer = organizer
    return event
}

const updateEvent = async (eventId: number, eventUpdateData: IEvent, userId: number) => {
    console.log("this data to be update", eventUpdateData)
    // title, description, category, date, location, total_seats, price
    const { title, description, category, date, location, total_seats, price } = eventUpdateData
    if (!title && !description && !category && !date && !location && !total_seats && price === undefined) {
        throw new AppError(400, 'Bad Request')
    }
    if (price !== undefined) {
        if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
            throw new AppError(400, "Bad request");
        }
    }

    // get total seats
    let updatedAvailableSeats

    const eventResponse = await pool.query(`
            SELECT total_seats, available_seats, organizer_id FROM events
            WHERE id = $1
        `, [eventId])
    if (eventResponse.rowCount === 0) throw new AppError(404, "Event not found")
    const event = eventResponse.rows[0]

    if (event.organizer_id !== userId) throw new AppError(403, "Not the owner")
    if (total_seats !== undefined) {
        if (total_seats <= 0) throw new AppError(400, "Bad request")
    }
    if (price) {
        if (typeof price !== "number" || price < 0) throw new AppError(400, "Bad request")
    }
    if (total_seats !== undefined) {
        const sold = event.total_seats - event.available_seats
        if (total_seats < sold) throw new AppError(400, "Bad request")
        updatedAvailableSeats = total_seats - sold
    }




    const result = await pool.query(`
        UPDATE events
        SET
        title = COALESCE($2, title),
        description = COALESCE($3, description),
        category = COALESCE($4, category),
        date = COALESCE($5, date),
        location = COALESCE($6, location),
        total_seats = COALESCE($7, total_seats),
        available_seats = COALESCE($8, available_seats),
        price = COALESCE($9, price),
        updated_at = NOW()
        WHERE id = $1
        RETURNING *
        `, [eventId, title, description, category, date, location, total_seats, updatedAvailableSeats, price])
    return result.rows[0]

}

const deleteEvent = async (eventId: number, userId: number) => {
    // * get event data to check organizer id
    const eventResponse = await pool.query(`
        SELECT * FROM events
        WHERE id = $1
        `, [eventId])
    if (eventResponse.rowCount === 0) throw new AppError(404, "Event not found")
    const event = eventResponse.rows[0]
    if (event.organizer_id !== userId) throw new AppError(403, "Not the owner")

    // * check if any booking exist on that event 
    const bookingsResponse = await pool.query(`
        SELECT * FROM bookings
        WHERE event_id = $1
        `, [eventId])
    if (bookingsResponse.rowCount !== 0) {
        const isBooked = bookingsResponse.rows.find((b) => b.status === "confirmed")
        if (isBooked) throw new AppError(400, "Event has confirmed bookings")
    }

    // * main events delete fn 
    await pool.query(`
        DELETE FROM events
        WHERE id = $1
        `, [eventId])





}

const eventServices = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent
}
export default eventServices