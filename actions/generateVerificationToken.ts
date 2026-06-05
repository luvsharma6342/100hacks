import jwt from "jsonwebtoken";

export function generateVerificationToken(userId: string) {
    return jwt.sign(
        {
            userId,
            type: "email-verification",
        },
        process.env.JWT_SECRET!,
        {
            expiresIn: "24h",
        }
    );
}