export interface IEventData {
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number
}
// title, description, category, date, location, total_seats, price
export interface IEvent {
    id?: number;
    title?: string;
    description?: string;
    category?: string;
    date?: Date | string;
    location?: string;
    total_seats?: number;
    available_seats?: number;
    price?: string | number;
    organizer_id?: number;
    created_at?: Date | string;
    updated_at?: Date | string;
}