import type { NextFunction, Request, Response } from "express"
import authServices from "./auth.service"
import { AppError } from "../../utils/AppError"


const handleSignUp = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.body) {
            throw new AppError(400, 'Please provide your signup details')
        }

        const result = await authServices.signup(req.body)

        res.status(201).send({
            "success": true,
            "message": "User registered successfully",
            data: result.rows[0]
        })
    } catch (error: any) {
        next(error)
    }
}

const handleLogin = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.body) throw new AppError(400, "Bad request")
        const result = await authServices.login(req.body)

        res.cookie("accessToken", result.token, {
            secure: false,
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            domain: "localhost"
        })


        res.send({
            success: true,
            message: "Login successful",
            data: result
        })

    } catch (error: any) {
        next(error)
    }
}

const authController = {
    handleSignUp,
    handleLogin
}

export default authController