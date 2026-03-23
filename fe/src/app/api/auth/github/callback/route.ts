import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
const JWT_SECRET = process.env.JWT_SECRET || "default_secret_key_change_me_in_prod";

export async function GET(req: NextRequest) {
    const code = req.nextUrl.searchParams.get("code");

    if (!code) {
        return NextResponse.json({ error: "No code provided" }, { status: 400 });
    }

    try {
        // 1. Exchange code for tokens
        const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({
                client_id: GITHUB_CLIENT_ID,
                client_secret: GITHUB_CLIENT_SECRET,
                code,
            }),
        });

        const tokenData = await tokenResponse.json();

        if (tokenData.error) {
            console.error("Token Error:", tokenData);
            return NextResponse.json({ error: "Failed to get tokens" }, { status: 400 });
        }

        const access_token = tokenData.access_token;

        // 2. Get User Info
        const userResponse = await fetch("https://api.github.com/user", {
            headers: {
                Authorization: `Bearer ${access_token}`,
            },
        });

        if (!userResponse.ok) {
            return NextResponse.json({ error: "Failed to get user info" }, { status: 400 });
        }

        const githubUser = await userResponse.json();

        // 2.5 Get User Email (if private)
        let email = githubUser.email;
        if (!email) {
            const emailResponse = await fetch("https://api.github.com/user/emails", {
                headers: {
                    Authorization: `Bearer ${access_token}`,
                },
            });
            if (emailResponse.ok) {
                const emails = await emailResponse.json();
                const primaryEmail = emails.find((e: any) => e.primary && e.verified);
                if (primaryEmail) email = primaryEmail.email;
            }
        }

        if (!email) {
            return NextResponse.json({ error: "No verified email found" }, { status: 400 });
        }

        await dbConnect();

        // 3. Find or Create User
        let user = await User.findOne({ email });

        if (!user) {
            user = await User.create({
                name: githubUser.name || githubUser.login,
                email: email,
                image: githubUser.avatar_url,
                provider: "github",
                githubId: githubUser.id.toString(),
            });
        } else {
            if (!user.githubId) {
                user.githubId = githubUser.id.toString();
                if (user.provider === 'manual') user.provider = 'github';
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
