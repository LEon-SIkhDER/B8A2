import dotenv from "dotenv"
dotenv.config()
const config = {
    PORT: process.env.PORT,
    DATABASE_URL: process.env.DATABASE_URL as string,
    JWT_SECRET: process.env.JWT_SECRET as string,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN

}
export default config