import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import authRouter from '../modules/auth/auth.router';
import eventRouter from '../modules/event/event.router';
import bookingRouter from '../modules/booking/bookings.router';
import { AppError } from '../utils/AppError';
import errorMiddleware from '../middleware/error.middleware';



const app: Express = express();
app.use(express.json())
app.use(express.text())
app.use(express.urlencoded({ extended: true }))


app.get('/', (req: Request, res: Response) => {
    res.send('Hello World!');
});


app.use("/api/v1/auth", authRouter)
app.use("/api/v1/events", eventRouter)
app.use("/api/v1/bookings", bookingRouter)

app.use((_req: Request, _res: Response, next: NextFunction) => {
    next(new AppError(404, 'Route not found'));
});

app.use(errorMiddleware)









export default app