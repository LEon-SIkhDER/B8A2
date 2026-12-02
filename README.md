# EventHive

This is the backend API for EventHive, an event and ticket booking platform. Users can sign up as an `attendee` or `organizer`. Organizers can create, update, and delete their own events, and users can browse or search events, book tickets, view their bookings, and cancel bookings.

## Links

- Live Deployment: https://eventhivea2.vercel.app/
- GitHub Repository: https://github.com/LEon-SIkhDER/B8A2
- Interview Video (Role-Based Authorization): https://drive.google.com/file/d/1vGKR2DimtupLV4G3P6J-zrJ2w78ZTrOq/view?usp=drive_link
- Interview Video (JWT Authentication Flow): https://drive.google.com/drive/u/1/folders/1vMHE_T_v49041nMTMltrZY2aY4NAMI-R

## Setup Instructions


1. Clone the repository and open the project folder.
2. Install dependencies:
```bash
npm install
```
3. Create a `.env` file using `.env.example` and add your database and JWT values.
4. Run the server:
```bash
npm run dev
```


## Environment Variables (.env.example)

```env
PORT=5000
DATABASE_URL=postgresql://<username>:<password>@<host>:<port>/<database>?sslmode=require
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
```

## API Endpoints

For protected routes, send the token in the `Authorization` header as `Bearer <JWT_TOKEN>` or `<JWT_TOKEN>`.

All responses return JSON with `success` and `message` (and `data` on success).

### Auth

**1. Register User**
- `POST /api/v1/auth/signup`
- Access: Public
- Body (`role` is optional, defaults to `attendee`, allowed: `attendee` or `organizer`):
```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```
- Returns `201` with created user (without password). Returns `400` on validation error, `409` if email already exists.

**2. Login**
- `POST /api/v1/auth/login`
- Access: Public
- Body:
```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```
- Returns `200` with `token` and `user`. Returns `400` on validation error, `401` on invalid email or password.

### Events

**3. Create Event**
- `POST /api/v1/events`
- Access: Organizer only
- Body:
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```
- Returns `201` with the created event (`available_seats` starts equal to `total_seats`). Errors: `400`, `401`, `403`.

**4. Get All Events**
- `GET /api/v1/events`
- Optional query: `?search=TypeScript` (case-insensitive search on `title` or `description`)
- Access: Public
- Returns `200` with list of events ordered by newest first (`created_at` descending).

**5. Get Single Event**
- `GET /api/v1/events/:id`
- Access: Public
- Returns `200` with event details and `organizer` (`id`, `name`, `email`). Errors: `400` invalid id, `404` not found.

**6. Update Event**
- `PATCH /api/v1/events/:id`
- Access: Organizer who created the event
- Body (send at least one field: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`):
```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```
- Updates `available_seats` when `total_seats` changes (`new_total_seats - sold`). Rejects with `400` if `total_seats` is less than tickets already sold. Other errors: `401`, `403`, `404`.

**7. Delete Event**
- `DELETE /api/v1/events/:id`
- Access: Organizer who created the event
- Returns `200` with `"data": null`. Cannot delete if there are `confirmed` bookings (`400`). Any `cancelled` bookings are deleted with the event. Other errors: `401`, `403`, `404`.

### Bookings

**8. Book Tickets**
- `POST /api/v1/bookings`
- Access: Logged-in user (organizers cannot book their own events -> `403`)
- Body:
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```
- Returns `201` with the booking (`status: "confirmed"`, `total_price` calculated automatically, `available_seats` reduced). Errors: `400` (invalid input, event date passed, not enough seats), `401`, `403`, `404`.

**9. Get My Bookings**
- `GET /api/v1/bookings`
- Access: Logged-in user
- Returns `200` with the user's bookings (newest first) including nested `event` (`id`, `title`, `date`, `location`). Error: `401`.

**10. Cancel Booking**
- `PATCH /api/v1/bookings/:id/cancel`
- Access: Booking owner
- Returns `200` with updated booking (`status: "cancelled"`) and restores `tickets_booked` back to `available_seats`. Errors: `400` (invalid id or event already passed), `401`, `403`, `404`, `409` (already cancelled).
