import type { NextFunction, Request, Response } from "express"
import sendError from "../../utils/sendError"
import authServices from "./auth.service"


const handleSignUp = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.body) {
            sendError(400, 'Please provide your signup details')
        }

        const result = await authServices.signup(req.body)

        res.status(201).send({
            "success": true,
            "message": "User registered successfully",
            data: result.rows[0]
        })
    } catch (error: any) {
        if (error?.code === "23505") {
            return res.status(409).send({
                success: false,
                status: 409,
                message: "email already registered",
                error

            })
        }
        res.status(error?.status || 500).send({
            success: false,
            status: error.status,
            message: error.message,
            error
        })
    }
}

const handleLogin = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.body) sendError(400, "Bad request")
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
        res.status(error.status || 500).send({
            success: false,
            status: error.status || 500,
            message: error.message || "Internal server Error",
            error
        })
    }
}

const authController = {
    handleSignUp,
    handleLogin
}

export default authController