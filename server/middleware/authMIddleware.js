import jwt from "jsonwebtoken";
import { User } from "../models/user.js";

export const authMiddleware = async (req, res, next) => {
    try {
        // Get token from cookie
        const token = req.cookies?.myCookie;
        // console.log(token)
        if (!token) {
            return res.status(401).json({
                message: "Authentication required"
            });
        }

        // Verify JWT
        const payload = jwt.verify(
            token,
            process.env.JWT_SECRET
        );
        //
        // console.log("payload", payload)
        const user = await User.findById(payload.sub)

        if (!user) {
            res.json({ message: "user not found" })
        }
        // Store user ID in request
        req.user = user;
        // console.log
        // console.log(req.user);


        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};