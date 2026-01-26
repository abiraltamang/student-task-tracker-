import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import prisma from "./prisma";

export const { handlers, signIn, signOut, auth } = NextAuth({
  // Netlify runs behind a proxy; this prevents "UntrustedHost" / mis-detected URLs.
  trustHost: true,
  adapter: PrismaAdapter(prisma),
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  pages: {
    signIn: "/",
  },
  callbacks: {
    async session({ session, token }) {
      if (session.user) {
        // Prefer DB lookup (ensures correct id with adapter), but don't crash if email is missing.
        if (session.user.email) {
          const user = await prisma.user.findUnique({
            where: { email: session.user.email },
          });
          if (user) {
            session.user.id = user.id;
            return session;
          }
        }

        // Fallback: token.sub (may be present depending on strategy/provider)
        if (token.sub) {
          session.user.id = token.sub;
        }
      }
      return session;
    },
  },
});

