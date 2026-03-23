"use server";

import dbConnect from "@/lib/db";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const JWT_SECRET = process.env.JWT_SECRET || "default_secret_key_change_me_in_prod";

type ActionResponse = {
    success: boolean;
    message?: string;
    error?: string;
};

export async function register(prevState: any, formData: FormData): Promise<ActionResponse> {
    try {
        await dbConnect();
        const name = formData.get("name") as string;
        const email = formData.get("email") as string;
        const password = formData.get("password") as string;

        if (!name || !email || !password) {
            return { success: false, error: "Please provide all fields." };
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return { success: false, error: "Email already exists." };
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            name,
            email,
            password: hashedPassword,
            provider: "manual",
        });

        return { success: true, message: "Account created! Please log in." };
    } catch (error) {
        console.error("Registration Error:", error);
        return { success: false, error: "Something went wrong." };
    }
}

export async function login(prevState: any, formData: FormData): Promise<ActionResponse> {
    try {
        await dbConnect();
        const email = formData.get("email") as string;
        const password = formData.get("password") as string;

        if (!email || !password) {
            return { success: false, error: "Please provide email and password." };
        }

        const user = await User.findOne({ email }).select("+password");

        if (!user || !user.password) {
            return { success: false, error: "Invalid credentials." };
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return { success: false, error: "Invalid credentials." };
        }

        // Create JWT
        const token = jwt.sign(
            { userId: user._id, email: user.email, name: user.name },
            JWT_SECRET,
            { expiresIn: "7d" }
        );

        // Set cookie
        (await cookies()).set("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            maxAge: 60 * 60 * 24 * 7, // 7 days
            path: "/",
        });

        return { success: true };
    } catch (error) {
        console.error("Login Error:", error);
        return { success: false, error: "Something went wrong." };
    }
}

export async function logout() {
    (await cookies()).delete("token");
    redirect("/login");
}

export async function loginWithGoogle() {
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    const REDIRECT_URI = process.env.REDIRECT_URI || "http://localhost:3000/api/auth/google/callback";

    if (!GOOGLE_CLIENT_ID) {
        throw new Error("Missing GOOGLE_CLIENT_ID");
    }

    const scope = "https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email";
    const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${REDIRECT_URI}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`;

    redirect(url);
}

export async function loginWithGithub() {
    const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
    const REDIRECT_URI = process.env.GITHUB_REDIRECT_URI || "http://localhost:3000/api/auth/github/callback";

    if (!GITHUB_CLIENT_ID) {
        throw new Error("Missing GITHUB_CLIENT_ID");
    }

    const url = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&redirect_uri=${REDIRECT_URI}&scope=user:email`;

    redirect(url);
}
