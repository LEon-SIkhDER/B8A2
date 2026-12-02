
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/config/config.ts
import dotenv from "dotenv";
dotenv.config();
var config = {
  PORT: process.env.PORT,
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN
};
var config_default = config;

// src/app/app.ts
import express from "express";

// src/modules/auth/auth.router.ts
import { Router } from "express";

// src/database/database.ts
import { Pool } from "pg";
var pool = new Pool({ connectionString: config_default.DATABASE_URL });
var connectToDatabase = async () => {
  try {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL, 
        role VARCHAR(15) DEFAULT 'attendee' CHECK(role IN ('attendee', 'organizer')) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
        )
        `);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY, 
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(100) NOT NULL,
        date TIMESTAMPTZ NOT NULL,
        location VARCHAR(255) NOT NULL,
        total_seats INT CHECK (total_seats > 0) NOT NULL,
        available_seats INT CHECK (available_seats >= 0 AND available_seats <= total_seats) NOT NULL,
        price NUMERIC(10, 2) CHECK (price >= 0) NOT NULL, 
        organizer_id INT REFERENCES users(id) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
        )
        `);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        event_id INT REFERENCES events(id) ON DELETE CASCADE NOT NULL,
        attendee_id INT REFERENCES users(id) NOT NULL,
        tickets_booked INT CHECK (tickets_booked > 0) NOT NULL,
        total_price NUMERIC(10, 2) NOT NULL,
        status VARCHAR(9) DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'cancelled')) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
        )
        `);
    console.log("database connected!");
  } catch (error) {
    console.error("database init error:", error);
  }
};

// src/utils/AppError.ts
var AppError = class extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
  }
  statusCode;
};

// src/modules/auth/auth.service.ts
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
var signup = async (userData) => {
  console.log(userData);
  const { name, email, password, role } = userData;
  if (!name || typeof name !== "string" || !name.trim()) {
    throw new AppError(400, "Name is required.");
  }
  if (!email || typeof email !== "string" || !email.trim()) {
    throw new AppError(400, "Email is required.");
  }
  if (!password || typeof password !== "string") {
    throw new AppError(400, "Password is required.");
  }
  if (role !== void 0 && role !== "attendee" && role !== "organizer") {
    throw new AppError(400, "Role must be either 'attendee' or 'organizer'.");
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(`
        INSERT INTO users(name, email, password, role)
        VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
        RETURNING id, name, email, role, created_at, updated_at
        `, [name, email, hashedPassword, role]);
  console.log(result);
  return result;
};
var login = async (loginData) => {
  const { email, password } = loginData;
  if (!email || !password) throw new AppError(400, "Bad Request");
  const result = await pool.query(`
                SELECT id, name, email, role, password FROM users
                WHERE email = $1
            `, [email]);
  console.log(result);
  if (result.rowCount === 0) throw new AppError(401, "Invalid email or password");
  const isMatched = await bcrypt.compare(password, result.rows[0].password);
  if (!isMatched) throw new AppError(401, "Invalid email or password");
  const user = result.rows[0];
  delete user.password;
  const jwtPayload = {
    id: user.id,
    role: user.role
  };
  const token = jwt.sign(jwtPayload, config_default.JWT_SECRET, { expiresIn: config_default.JWT_EXPIRES_IN });
  return { user, token };
};
var authServices = {
  signup,
  login
};
var auth_service_default = authServices;

// src/modules/auth/auth.controller.ts
var handleSignUp = async (req, res, next) => {
  try {
    if (!req.body) {
      throw new AppError(400, "Please provide your signup details");
    }
    const result = await auth_service_default.signup(req.body);
    res.status(201).send({
      "success": true,
      "message": "User registered successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var handleLogin = async (req, res, next) => {
  try {
    if (!req.body) throw new AppError(400, "Bad request");
    const result = await auth_service_default.login(req.body);
    res.cookie("accessToken", result.token, {
      secure: false,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      domain: "localhost"
    });
    res.send({
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var authController = {
  handleSignUp,
  handleLogin
};
var auth_controller_default = authController;

// src/modules/auth/auth.router.ts
var router = Router();
router.post("/signup", auth_controller_default.handleSignUp);
router.post("/login", auth_controller_default.handleLogin);
var authRouter = router;
var auth_router_default = authRouter;

// src/modules/event/event.router.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var createEvent = async (eventData, organizerId) => {
  const { title, description, category, date, location, total_seats, price } = eventData;
  if (!title || !description || !category || !date || !location || total_seats == null || price == null) throw new AppError(400, "All event fields are required.");
  if (total_seats <= 0) throw new AppError(400, "Total seats must be greater than zero");
  const result = await pool.query(`
            INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
            VALUES($1, $2, $3, $4, $5, $6, $6, $7, $8)
            RETURNING *
        `, [title, description, category, date, location, total_seats, price, organizerId]);
  return result.rows[0];
};
var getAllEvents = async () => {
  const result = await pool.query(`
            SELECT * FROM events
            ORDER BY created_at DESC
            `);
  return result.rows;
};
var getSingleEvent = async (id) => {
  const result = await pool.query(` 
        SELECT * FROM events
        WHERE id = $1
    `, [id]);
  if (result.rowCount === 0) throw new AppError(404, "Event not found");
  const event = result.rows[0];
  const organizerData = await pool.query(`
        SELECT id, name, email from users
        WHERE id = $1
    `, [event.organizer_id]);
  const organizer = organizerData.rows[0];
  event.organizer = organizer;
  return event;
};
var updateEvent = async (eventId, eventUpdateData, userId) => {
  console.log("this data to be update", eventUpdateData);
  const { title, description, category, date, location, total_seats, price } = eventUpdateData;
  if (!title && !description && !category && !date && !location && !total_seats && price === void 0) {
    throw new AppError(400, "Bad Request");
  }
  if (price !== void 0) {
    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
      throw new AppError(400, "Bad request");
    }
  }
  let updatedAvailableSeats;
  const eventResponse = await pool.query(`
            SELECT total_seats, available_seats, organizer_id FROM events
            WHERE id = $1
        `, [eventId]);
  if (eventResponse.rowCount === 0) throw new AppError(404, "Event not found");
  const event = eventResponse.rows[0];
  if (event.organizer_id !== userId) throw new AppError(403, "Not the owner");
  if (total_seats !== void 0) {
    if (total_seats <= 0) throw new AppError(400, "Bad request");
  }
  if (price) {
    if (typeof price !== "number" || price < 0) throw new AppError(400, "Bad request");
  }
  if (total_seats !== void 0) {
    const sold = event.total_seats - event.available_seats;
    if (total_seats < sold) throw new AppError(400, "Bad request");
    updatedAvailableSeats = total_seats - sold;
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
        `, [eventId, title, description, category, date, location, total_seats, updatedAvailableSeats, price]);
  return result.rows[0];
};
var deleteEvent = async (eventId, userId) => {
  const eventResponse = await pool.query(`
        SELECT * FROM events
        WHERE id = $1
        `, [eventId]);
  if (eventResponse.rowCount === 0) throw new AppError(404, "Event not found");
  const event = eventResponse.rows[0];
  if (event.organizer_id !== userId) throw new AppError(403, "Not the owner");
  const bookingsResponse = await pool.query(`
        SELECT * FROM bookings
        WHERE event_id = $1
        `, [eventId]);
  if (bookingsResponse.rowCount !== 0) {
    const isBooked = bookingsResponse.rows.find((b) => b.status === "confirmed");
    if (isBooked) throw new AppError(400, "Event has confirmed bookings");
  }
  await pool.query(`
        DELETE FROM events
        WHERE id = $1
        `, [eventId]);
};
var eventServices = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};
var event_service_default = eventServices;

// src/modules/event/event.controller.ts
var handleCreateEvent = async (req, res, next) => {
  try {
    if (!req.body) throw new AppError(400, "Please provide the event details.");
    const organizerId = req.user?.id;
    if (!organizerId) throw new AppError(401, "Unauthorized Access");
    const result = await event_service_default.createEvent(req.body, organizerId);
    res.status(201).send({
      success: true,
      message: "Event created successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var handleGetAllEvents = async (req, res, next) => {
  try {
    const result = await event_service_default.getAllEvents();
    res.status(200).send({
      success: true,
      message: "Events retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var handleGetSingleEvent = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid event ID");
    const result = await event_service_default.getSingleEvent(id);
    res.status(200).send({
      success: true,
      message: "Event retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var handleUpdateEvent = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!req.user?.id) throw new AppError(401, "Unauthorized access");
    if (!req.body || Object.keys(req.body).length === 0) throw new AppError(400, "Please provide fields to update");
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Bad request");
    const result = await event_service_default.updateEvent(id, req.body, userId);
    res.status(200).send({
      success: true,
      message: "Event updated successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var handleDeleteEvent = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new AppError(400, "Bad request");
    if (!req.user?.id) throw new AppError(401, "Unauthorized access");
    if (id <= 0) throw new AppError(400, "Bad Request");
    await event_service_default.deleteEvent(id, req.user.id);
    res.status(200).send({
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (error) {
    next(error);
  }
};
var eventController = {
  handleCreateEvent,
  handleGetAllEvents,
  handleGetSingleEvent,
  handleUpdateEvent,
  handleDeleteEvent
};
var event_controller_default = eventController;

// src/middleware/verifyUser.ts
import jwt2 from "jsonwebtoken";
var verifyUser = (role) => {
  return async (req, res, next) => {
    try {
      const tokenString = req.headers.authorization;
      if (!tokenString) throw new AppError(401, "Unauthorized Access");
      const tokenArr = tokenString?.split(" ");
      if (!tokenArr) throw new AppError(401, "Unauthorized Access");
      let token;
      if (tokenArr.length === 1) {
        token = tokenArr[0];
      }
      if (tokenArr.length === 2) {
        if (tokenArr[0] !== "Bearer") {
          throw new AppError(401, "Unauthorized Access");
        }
        token = tokenArr[1];
      }
      if (!token) throw new AppError(401, "Unauthorized Access");
      let decoded;
      try {
        const preDecoded = jwt2.verify(token, config_default.JWT_SECRET);
        if (typeof preDecoded === "string" || !preDecoded.id || !preDecoded.role) {
          throw new AppError(401, "Unauthorized Access");
        }
        decoded = preDecoded;
      } catch (error) {
        throw new AppError(401, "Unauthorized Access");
      }
      if (role) {
        if (role.length && !role.includes(decoded.role)) throw new AppError(403, "Forbidden");
      }
      req.user = decoded;
      next();
    } catch (error) {
      next(error);
    }
  };
};
var verifyUser_default = verifyUser;

// src/modules/event/event.router.ts
var router2 = Router2();
router2.get("/", event_controller_default.handleGetAllEvents);
router2.get("/:id", event_controller_default.handleGetSingleEvent);
router2.patch("/:id", verifyUser_default(["organizer"]), event_controller_default.handleUpdateEvent);
router2.post("/", verifyUser_default(["organizer"]), event_controller_default.handleCreateEvent);
router2.delete("/:id", verifyUser_default(["organizer"]), event_controller_default.handleDeleteEvent);
var eventRouter = router2;
var event_router_default = eventRouter;

// src/modules/booking/bookings.router.ts
import { Router as Router3 } from "express";

// src/modules/booking/bookings.services.ts
var bookTickets = async (bookingData, userData) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { event_id, tickets_booked } = bookingData;
    if (!Number.isInteger(event_id) || event_id <= 0) throw new AppError(400, "Invalid event id");
    if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) throw new AppError(400, "Tickets booked must be at least 1");
    const eventResponse = await client.query(`
            SELECT * FROM events
            WHERE id = $1
            FOR UPDATE
    `, [event_id]);
    if (eventResponse.rowCount === 0) throw new AppError(404, "Not Found");
    const event = eventResponse.rows[0];
    if (event.organizer_id === userData.id) throw new AppError(403, "Organizers cannot book their own events.");
    if (new Date(event.date) < /* @__PURE__ */ new Date()) throw new AppError(400, "Bad Request");
    if (event.available_seats < tickets_booked) throw new AppError(400, "Insufficient seats");
    const total_price = event.price * tickets_booked;
    const newAvailableSeats = event.available_seats - tickets_booked;
    const bookingResponse = await client.query(`
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
        VALUES ($1, $2, $3, $4)
        RETURNING *
        `, [event_id, userData.id, tickets_booked, total_price]);
    await client.query(`
        UPDATE events
        SET
        available_seats = COALESCE($1, available_seats),
        updated_at = NOW()
        WHERE id = $2
    `, [newAvailableSeats, event_id]);
    await client.query("COMMIT");
    return bookingResponse.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getUsersBookings = async (userData) => {
  if (!userData.id) throw new AppError(401, "Invalid token");
  const bookingsResponse = await pool.query(`
        SELECT * FROM bookings
        WHERE attendee_id = $1
        ORDER BY created_at DESC
        `, [userData.id]);
  if (bookingsResponse.rowCount === 0) return [];
  const bookings = bookingsResponse.rows;
  const eventIds = [...new Set(bookings.map((item) => item.event_id))];
  const eventResponse = await pool.query(`
        SELECT id, title, date, location FROM events
        WHERE id = ANY($1)
        `, [eventIds]);
  const events = eventResponse.rows;
  return bookings.map(({ event_id, updated_at, attendee_id, ...rest }) => ({ ...rest, event: events.find((event) => event.id === event_id) }));
};
var updateBookingsStatus = async (id, userId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingResponse = await client.query(`
            SELECT * FROM bookings
            WHERE id =$1
            FOR UPDATE
            `, [id]);
    if (bookingResponse.rowCount === 0) throw new AppError(404, "Booking not found");
    const booking = bookingResponse.rows[0];
    if (booking.attendee_id !== userId) throw new AppError(403, "Forbidden");
    if (booking.status === "cancelled") throw new AppError(409, "Conflict");
    const eventResponse = await client.query(`
            SELECT * FROM events
            WHERE id = $1
        `, [booking.event_id]);
    if (eventResponse.rowCount === 0) throw new AppError(404, "Event not found");
    const event = eventResponse.rows[0];
    if (new Date(event.date) < /* @__PURE__ */ new Date()) throw new AppError(400, "A booking cannot be cancelled after the event has started");
    const result = await client.query(`
        UPDATE bookings
        SET 
        status = 'cancelled', updated_at = NOW()
        WHERE id = $1
        RETURNING *
        `, [id]);
    if (result.rowCount === 0) throw new AppError(404, "Not Found");
    await client.query(`
            UPDATE events
            SET available_seats = available_seats + $2 , updated_at = NOW()
            WHERE id = $1
            `, [booking.event_id, booking.tickets_booked]);
    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var bookingsServices = {
  bookTickets,
  getUsersBookings,
  updateBookingsStatus
};
var bookings_services_default = bookingsServices;

// src/modules/booking/bookings.controller.ts
var handleEventBooking = async (req, res, next) => {
  try {
    if (!req.body) throw new AppError(400, "Please provide your booking details");
    if (!req.user) throw new AppError(401, "Unauthorized Access");
    const result = await bookings_services_default.bookTickets(req.body, req.user);
    res.status(201).send({
      success: true,
      message: "Tickets booked successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var handleGetUsersBookings = async (req, res, next) => {
  try {
    if (!req.user) throw new AppError(401, "Invalid token");
    const result = await bookings_services_default.getUsersBookings(req.user);
    res.status(200).send({
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var handleBookingsUpdate = async (req, res, next) => {
  try {
    const id = Number(req.params?.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Bad request");
    if (!req?.user?.id) throw new AppError(401, "Unauthorized Access");
    const result = await bookings_services_default.updateBookingsStatus(id, req.user.id);
    res.status(200).send({
      success: true,
      message: "Booking cancelled successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var bookingsController = {
  handleEventBooking,
  handleGetUsersBookings,
  handleBookingsUpdate
};
var bookings_controller_default = bookingsController;

// src/modules/booking/bookings.router.ts
var router3 = Router3();
router3.get("/", verifyUser_default(), bookings_controller_default.handleGetUsersBookings);
router3.patch("/:id/cancel", verifyUser_default(), bookings_controller_default.handleBookingsUpdate);
router3.post("/", verifyUser_default(), bookings_controller_default.handleEventBooking);
var bookingRouter = router3;
var bookings_router_default = bookingRouter;

// src/middleware/error.middleware.ts
var errorMiddleware = (err, _req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  let statusCode = 500;
  let message = "Internal Server Error";
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof SyntaxError && "body" in err) {
    statusCode = 400;
    message = "Invalid JSON payload";
  } else if (err?.code === "23505") {
    statusCode = 409;
    message = "Email already registered";
  } else {
    console.error(err);
  }
  res.status(statusCode).json({
    success: false,
    message
  });
};
var error_middleware_default = errorMiddleware;

// src/app/app.ts
var app = express();
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
app.get("/", (req, res) => {
  res.send("Hello World!");
});
app.use("/api/v1/auth", auth_router_default);
app.use("/api/v1/events", event_router_default);
app.use("/api/v1/bookings", bookings_router_default);
app.use((_req, _res, next) => {
  next(new AppError(404, "Route not found"));
});
app.use(error_middleware_default);
var app_default = app;

// src/server.ts
app_default.listen(config_default.PORT, () => {
  connectToDatabase();
  console.log(`Server is running on port ${config_default.PORT}`);
});
var server_default = app_default;
export {
  server_default as default
};
//# sourceMappingURL=server.js.map