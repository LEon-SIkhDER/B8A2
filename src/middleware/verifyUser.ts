import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/config";
import { AppError } from "../utils/AppError";


const verifyUser = (role?: string[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const tokenString = req.headers.authorization
            if (!tokenString) throw new AppError(401, "Unauthorized Access")
            const tokenArr = tokenString?.split(" ")
            if (!tokenArr) throw new AppError(401, 'Unauthorized Access')
            let token
            if (tokenArr.length === 1) {
                token = tokenArr[0]
            }
            if (tokenArr.length === 2) {
                if (tokenArr[0] !== "Bearer") {
                    throw new AppError(401, 'Unauthorized Access')
                }
                token = tokenArr[1]
            }
            if (!token) throw new AppError(401, "Unauthorized Access")
            let decoded
            try {
                const preDecoded = jwt.verify(token, config.JWT_SECRET) as JwtPayload
                if (typeof preDecoded === "string" || !preDecoded.id || !preDecoded.role) {
                    throw new AppError(401, "Unauthorized Access");
                }
                decoded = preDecoded
            } catch (error) {
                throw new AppError(401, "Unauthorized Access")
            }
            if (role) {
                if (role.length && !role.includes(decoded.role)) throw new AppError(403, "Forbidden")
            }
            req.user = decoded
            next()
        } catch (error: any) {
            next(error)

        }
    };
}

export default verifyUser;