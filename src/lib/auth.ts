import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { PrismaClient } from "@prisma/client"
import { ROLE_GROUPS, getScopeLevel } from "@/lib/permissions"

declare module "next-auth" {
  interface User {
    role: string
    roleGroup: string
    businessUnitIds: string[]
  }
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: string
      roleGroup: string
      businessUnitIds: string[]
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
            include: {
              role: true,
              businessUnitAssignments: {
                select: { businessUnitId: true },
              },
            },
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

          const roleGroup = ROLE_GROUPS[user.role.name] || user.role.name
          const businessUnitIds = user.businessUnitAssignments.map(
            (a) => a.businessUnitId
          )

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role.name,
            roleGroup,
            businessUnitIds,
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
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const u = user as any
        token.role = u.role
        token.roleGroup = u.roleGroup
        token.businessUnitIds = u.businessUnitIds
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const su = session.user as any
        su.id = token.id
        su.role = token.role
        su.roleGroup = token.roleGroup
        su.businessUnitIds = token.businessUnitIds
      }
      return session
    },
  },
})
