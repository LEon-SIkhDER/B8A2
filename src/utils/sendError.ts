const sendError = (status: number, message: string) => {
    const err = new Error(message)
    throw Object.assign(err, { status })
}
export default sendError