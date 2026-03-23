"use client"

import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent } from "@/components/ui/card"
import { Mail, Lock, User, Loader2 } from "lucide-react"
import { useState, useActionState } from "react"
import { login, register, loginWithGoogle, loginWithGithub } from "@/app/actions/auth"
import { useFormStatus } from "react-dom"
import { useRouter } from "next/navigation"

export default function SignInForm() {
  const [isLogin, setIsLogin] = useState(true)
  const [state, formAction] = useActionState(isLogin ? login : register, null)
  const router = useRouter()

  if (state?.success === true) {
    router.push("/dashboard") // Redirect on successful login
  }

  return (
    <Card className="w-full max-w-md rounded-2xl shadow-md border bg-background">
      <CardContent className="p-6 flex flex-col gap-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">{isLogin ? "Welcome Back" : "Create Account"}</h1>
          <p className="text-sm text-muted-foreground">{isLogin ? "Sign in to continue" : "Sign up to get started"}</p>
        </div>

        <form action={formAction} className="flex flex-col gap-4">
          {state?.error && (
            <div className="text-red-500 text-sm p-2 bg-red-50 rounded text-center">
              {state.error}
            </div>
          )}
          {state?.success && state?.message && (
            <div className="text-green-500 text-sm p-2 bg-green-50 rounded text-center">
              {state.message}
            </div>
          )}

          {!isLogin && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Full Name</Label>
              <div className="flex items-center gap-2 border rounded-lg px-3 h-12 focus-within:ring-2 focus-within:ring-ring">
                <User className="h-5 w-5 text-muted-foreground" />
                <Input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="John Doe"
                  className="border-0 shadow-none focus-visible:ring-0"
                  required
                />
              </div>
            </div>
          )}

          {/* Email */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <div className="flex items-center gap-2 border rounded-lg px-3 h-12 focus-within:ring-2 focus-within:ring-ring">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="Enter your email"
                className="border-0 shadow-none focus-visible:ring-0"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <div className="flex items-center gap-2 border rounded-lg px-3 h-12 focus-within:ring-2 focus-within:ring-ring">
              <Lock className="h-5 w-5 text-muted-foreground" />
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Enter your password"
                className="border-0 shadow-none focus-visible:ring-0"
                required
              />
            </div>
          </div>

          {/* Remember me & Forgot */}
          {isLogin && (
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Checkbox id="remember" name="remember" />
                <Label htmlFor="remember" className="text-sm font-normal">
                  Remember me
                </Label>
              </div>
              <button type="button" className="text-sm text-primary hover:underline">
                Forgot password?
              </button>
            </div>
          )}

          {/* Submit */}
          <SubmitButton isLogin={isLogin} />
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
          </div>
        </div>

        {/* Social login buttons */}
        <div className="flex flex-col gap-3">
          <form action={loginWithGoogle}>
            <Button
              variant="outline"
              className="w-full h-12 rounded-lg flex items-center justify-center gap-3"
              type="submit"
            >
              <Image
                src="https://www.svgrepo.com/show/355037/google.svg"
                alt="Google"
                width={20}
                height={20}
              />
              Continue with Google
            </Button>
          </form>

          <form action={loginWithGithub}>
            <Button
              variant="outline"
              className="w-full h-12 rounded-lg flex items-center justify-center gap-3"
              type="submit"
            >
              <Image
                src="https://www.svgrepo.com/show/303615/github-icon-1-logo.svg"
                alt="GitHub"
                width={20}
                height={20}
              />
              Continue with GitHub
            </Button>
          </form>
        </div>

        {/* Signup Toggle */}
        <p className="text-center text-sm text-muted-foreground">
          {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="text-primary cursor-pointer hover:underline font-medium"
          >
            {isLogin ? "Sign Up" : "Sign In"}
          </button>
        </p>
      </CardContent>
    </Card>
  )
}

function SubmitButton({ isLogin }: { isLogin: boolean }) {
  const { pending } = useFormStatus()

  return (
    <Button variant="default" className="w-full h-12 text-base font-medium rounded-lg" disabled={pending}>
      {pending ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
      {isLogin ? "Sign In" : "Create Account"}
    </Button>
  )
}
