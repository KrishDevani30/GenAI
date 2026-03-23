import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI || "http://localhost:3000/api/auth/google/callback";
const JWT_SECRET = process.env.JWT_SECRET || "default_secret_key_change_me_in_prod";

export async function GET(req: NextRequest) {
    const code = req.nextUrl.searchParams.get("code");

    if (!code) {
        return NextResponse.json({ error: "No code provided" }, { status: 400 });
    }

    try {
        // 1. Exchange code for tokens
        const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                code,
                client_id: GOOGLE_CLIENT_ID!,
                client_secret: GOOGLE_CLIENT_SECRET!,
                redirect_uri: REDIRECT_URI,
                grant_type: "authorization_code",
            }),
        });

        const tokenData = await tokenResponse.json();

        if (!tokenResponse.ok) {
            console.error("Token Error:", tokenData);
            return NextResponse.json({ error: "Failed to get tokens" }, { status: 400 });
        }

        const { id_token, access_token } = tokenData;

        // 2. Get User Info
        const userResponse = await fetch(`https://www.googleapis.com/oauth2/v1/userinfo?alt=json&access_token=${access_token}`, {
            headers: {
                Authorization: `Bearer ${access_token}`,
            },
        });

        if (!userResponse.ok) {
            return NextResponse.json({ error: "Failed to get user info" }, { status: 400 });
        }

        const googleUser = await userResponse.json();

        await dbConnect();

        // 3. Find or Create User
        let user = await User.findOne({ email: googleUser.email });

        if (!user) {
            user = await User.create({
                name: googleUser.name,
                email: googleUser.email,
                image: googleUser.picture,
                provider: "google",
                googleId: googleUser.id,
            });
        } else {
            if (!user.googleId) {
                user.googleId = googleUser.id;
                if (user.provider === 'manual') user.provider = 'google';
                await user.save();
            }
        }

        // 4. Create JWT
        const token = jwt.sign(
            { userId: user._id, email: user.email, name: user.name, image: user.image },
            JWT_SECRET,
            { expiresIn: "7d" }
        );

        // 5. Set Cookie
        (await cookies()).set("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            maxAge: 60 * 60 * 24 * 7, // 7 days
            path: "/",
        });

        // 6. Redirect
        return NextResponse.redirect(new URL("/dashboard", req.url));

    } catch (error) {
        console.error("Auth Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
