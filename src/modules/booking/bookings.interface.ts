export interface IBookingsData {

    event_id: number;
    tickets_booked: number

}

export interface IBookings {
    id?: number;
    event_id: number;
    attendee_id: number;
    tickets_booked: number;
    total_price: number;
    status: "confirmed" | "canceled";
    created_at: Date | string;
    updated_at: Date | string;
}