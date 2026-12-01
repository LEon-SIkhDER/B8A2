import express, { type Express } from 'express';
import authRouter from '../modules/auth/auth.router';
import eventRouter from '../modules/event/event.router';
import bookingRouter from '../modules/booking/bookings.router';



const app: Express = express();
app.use(express.json())
app.use(express.text())
app.use(express.urlencoded({ extended: true }))

app.use("/api/v1/auth", authRouter)
app.use("/api/v1/events", eventRouter)
app.use("/api/v1/bookings", bookingRouter)











export default app