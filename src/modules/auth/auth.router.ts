import { Router } from "express";
import authController from "./auth.controller";

const router = Router()

router.post("/signup", authController.handleSignUp)
router.post("/login", authController.handleLogin)


const authRouter = router

export default authRouter