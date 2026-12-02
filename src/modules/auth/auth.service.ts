import config from "../../config/config";
import { pool } from "../../database/database"
import { AppError } from "../../utils/AppError";
import type { ILoginData, IUserData } from "./auth.interface"
import bcrypt from "bcrypt";
import jwt, { type SignOptions } from 'jsonwebtoken'

const signup = async (userData: IUserData) => {
    console.log(userData)

    const { name, email, password, role } = userData

    if (!name || typeof name !== "string" || !name.trim()) {
        throw new AppError(400, "Name is required.");
    }
    if (!email || typeof email !== "string" || !email.trim()) {
        throw new AppError(400, "Email is required.");
    }
    if (!password || typeof password !== "string") {
        throw new AppError(400, "Password is required.");
    }
    if (role !== undefined && role !== "attendee" && role !== "organizer") {
        throw new AppError(400, "Role must be either 'attendee' or 'organizer'.");
    }



    const hashedPassword = await bcrypt.hash(password, 10)

    const result = await pool.query(`
        INSERT INTO users(name, email, password, role)
        VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
        RETURNING id, name, email, role, created_at, updated_at
        `, [name, email, hashedPassword, role])
    console.log(result)
    return result
}

const login = async (loginData: ILoginData) => {
    const { email, password } = loginData
    if (!email || !password) throw new AppError(400, "Bad Request")

    const result = await pool.query(`
                SELECT id, name, email, role, password FROM users
                WHERE email = $1
            `, [email])
    console.log(result)

    if (result.rowCount === 0) throw new AppError(401, "Invalid email or password")
    const isMatched = await bcrypt.compare(password, result.rows[0].password)
    if (!isMatched) throw new AppError(401, "Invalid email or password")
    const user = result.rows[0]
    delete user.password

    //  token related code

    const jwtPayload = {
        id: user.id,
        role: user.role
    }

    const token = jwt.sign(jwtPayload, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]> })

    return { user, token }
    // const result = await pool.query(`

    // `)

}

const authServices = {
    signup,
    login
}
export default authServices