import type { JwtPayload } from "jsonwebtoken"
import { pool } from "../../database/database"
import type { IBookings, IBookingsData } from "./bookings.interface"
import { AppError } from "../../utils/AppError"

const bookTickets = async (bookingData: IBookingsData, userData: JwtPayload) => {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")

        const { event_id, tickets_booked } = bookingData
        if (!Number.isInteger(event_id) || event_id <= 0) throw new AppError(400, "Invalid event id")
        if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) throw new AppError(400, "Tickets booked must be at least 1")

        const eventResponse = await client.query(`
            SELECT * FROM events
            WHERE id = $1
            FOR UPDATE
    `, [event_id])

        if (eventResponse.rowCount === 0) throw new AppError(404, 'Not Found')
        const event = eventResponse.rows[0]
        if (event.organizer_id === userData.id) throw new AppError(403, "Organizers cannot book their own events.")
        if (new Date(event.date) < new Date()) throw new AppError(400, "Bad Request")
        if (event.available_seats < tickets_booked) throw new AppError(400, "Insufficient seats")

        const total_price = event.price * tickets_booked
        const newAvailableSeats = event.available_seats - tickets_booked

        const bookingResponse = await client.query(`
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
        VALUES ($1, $2, $3, $4)
        RETURNING *
        `, [event_id, userData.id, tickets_booked, total_price])

        await client.query(`
        UPDATE events
        SET
        available_seats = COALESCE($1, available_seats),
        updated_at = NOW()
        WHERE id = $2
    `, [newAvailableSeats, event_id])
        await client.query("COMMIT")
        return bookingResponse.rows[0]

    } catch (error) {
        await client.query("ROLLBACK")
        throw error

    } finally {
        client.release()
    }





}

const getUsersBookings = async (userData: JwtPayload) => {
    if (!userData.id) throw new AppError(401, "Invalid token")
    const bookingsResponse = await pool.query(`
        SELECT * FROM bookings
        WHERE attendee_id = $1
        ORDER BY created_at DESC
        `, [userData.id])
    if (bookingsResponse.rowCount === 0) return []
    const bookings: IBookings[] = bookingsResponse.rows // array
    const eventIds = [...new Set(bookings.map((item) => item.event_id))]
    const eventResponse = await pool.query(`
        SELECT id, title, date, location FROM events
        WHERE id = ANY($1)
        `, [eventIds])
    const events = eventResponse.rows
    return bookings.map(({ event_id, updated_at, attendee_id, ...rest }) => ({ ...rest, event: events.find((event) => event.id === event_id) }))
}

const updateBookingsStatus = async (id: number, userId: number) => {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        // get all bookings data to update
        const bookingResponse = await client.query(`
            SELECT * FROM bookings
            WHERE id =$1
            FOR UPDATE
            `, [id])
        if (bookingResponse.rowCount === 0) throw new AppError(404, "Booking not found")
        const booking = bookingResponse.rows[0]
        if (booking.attendee_id !== userId) throw new AppError(403, "Forbidden")
        if (booking.status === "cancelled") throw new AppError(409, "Conflict")

        // * event related code
        const eventResponse = await client.query(`
            SELECT * FROM events
            WHERE id = $1
        `, [booking.event_id])
        if (eventResponse.rowCount === 0) throw new AppError(404, "Event not found")
        const event = eventResponse.rows[0]
        if (new Date(event.date) < new Date()) throw new AppError(400, "A booking cannot be cancelled after the event has started")

        // * update bookings
        const result = await client.query(`
        UPDATE bookings
        SET 
        status = 'cancelled', updated_at = NOW()
        WHERE id = $1
        RETURNING *
        `, [id])
        if (result.rowCount === 0) throw new AppError(404, "Not Found")

        // * restore seat
        await client.query(`
            UPDATE events
            SET available_seats = available_seats + $2 , updated_at = NOW()
            WHERE id = $1
            `, [booking.event_id, booking.tickets_booked])

        await client.query("COMMIT")

        return result.rows[0]

    } catch (error: any) {
        await client.query("ROLLBACK")
        throw error

    } finally {
        client.release()
    }
}

const bookingsServices = {
    bookTickets,
    getUsersBookings,
    updateBookingsStatus
}
export default bookingsServices