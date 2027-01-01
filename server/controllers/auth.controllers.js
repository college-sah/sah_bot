
import { User } from "../models/user.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const oneDayMs = 24 * 60 * 60 * 1000;

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: oneDayMs
};

// Generate JWT
function createToken(userId) {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT secret is not set");
    }

    return jwt.sign(
        {},
        secret,
        {
            subject: userId.toString(),
            expiresIn: "1d"
        }
    );
}

// Public user information
const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email
});

// REGISTER
export const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password.trim()
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const emailValid =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

        if (!emailValid || password.length < 5) {
            return res.status(400).json({
                message: "Invalid email or password must be at least 5 characters"
            });
        }

        const normalEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: name.trim(),
            email: normalEmail,
            password: hashedPassword
        });

        const token = createToken(user._id);

        res.cookie("myCookie", token, cookieOptions);

        return res.status(201).json({
            message: "User registered successfully",
            user: publicUser(user)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        return next(error);
    }
};


// LOGIN
export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const normalEmail = email.trim().toLowerCase();

        // Find user
        // const userExist = await User.findOne({
        //     email: normalEmail
        // }).select("+password");

        const userExist = await User.findOne({ email: normalEmail })

        // Check user and password
        if (
            !userExist ||
            !(await bcrypt.compare(password, userExist.password))
        ) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT
        const token = createToken(userExist._id);

        // Store token in cookie
        res.cookie("myCookie", token, cookieOptions);

        // Send response
        return res.status(200).json({
            message: "Login successful",
            user: publicUser(userExist)
        });

    } catch (error) {
        return next(error);
    }
};



export const logout = (req, res, next) => {
    try {
        res.clearCookie("myCookie", {
            httpOnly: cookieOptions.httpOnly,
            secure: cookieOptions.secure,
            sameSite: cookieOptions.sameSite,
            path: cookieOptions.path,


        })
        return res.json({
            message: "logout sucessfully "
        })
    } catch (error) {
        return next(error)
    }
}


//get current user
export const getCurrentUser = async (req, res, next) => {
    // console.log("req.user info", req.user._id)
    const user = await User.findById(req.user)

    return res.json({
        message: "user data below",
        user: publicUser(req.user)
    })

}