import type { ErrorRequestHandler } from "express";
import { AppError } from "../utils/AppError";

interface PgError {
    code?: string;
}

const errorMiddleware: ErrorRequestHandler = (err, _req, res, next) => {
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
    } else if ((err as PgError)?.code === "23505") {
        statusCode = 409;
        message = "Email already registered";
    } else {
        console.error(err);
    }

    res.status(statusCode).json({
        success: false,
        message,
    });
};

export default errorMiddleware;