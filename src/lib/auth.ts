import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { PrismaClient } from "@prisma/client"

declare module "next-auth" {
  interface User {
    role: string
  }
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: string
    }
  }
}

function getPrisma() {
  return new PrismaClient()
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            return null
          }

          const email = String(credentials.email)
          const password = String(credentials.password)

          const prisma = getPrisma()

          const user = await prisma.user.findUnique({
            where: { email },
            include: { role: true },
          })

          if (!user) {
            await prisma.$disconnect()
            return null
          }

          if (user.status === "DISABLED") {
            await prisma.$disconnect()
            return null
          }

          const isValid = await bcrypt.compare(password, user.password)

          if (!isValid) {
            await prisma.$disconnect()
            return null
          }

          await prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          })

          await prisma.$disconnect()

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role.name,
          }
        } catch (err) {
          console.error("[Auth] Authorize error:", err)
          return null
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = (user as unknown as { role: string }).role
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
      }
      return session
    },
  },
})
