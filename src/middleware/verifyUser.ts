import type { NextFunction, Request, Response } from "express";
import sendError from "../utils/sendError";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/config";


const verifyUser = (role?: string[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const tokenString = req.headers.authorization
            if (!tokenString) sendError(401, "Unauthorized Access")
            const tokenArr = tokenString?.split(" ")
            if (!tokenArr) return sendError(401, 'Unauthorized Access')
            let token
            if (tokenArr.length === 1) {
                token = tokenArr[0]
            }
            if (tokenArr.length === 2) {
                token = tokenArr[1]
            }
            if (!token) return sendError(401, "Unauthorized Access")
            let decoded
            try {
                decoded = jwt.verify(token, config.JWT_SECRET) as JwtPayload
            } catch {
                return sendError(401, "Unauthorized Access")
            }
            if (role) {
                if (role.length && !role.includes(decoded.role)) sendError(403, "Forbidden")
            }
            req.user = decoded
            next()
        } catch (error: any) {
            res.status(error.status || 500).send({
                success: false,
                status: error.status || 500,
                message: error.message || "Internal server error",
                error
            })

        }
    };
}

export default verifyUser;