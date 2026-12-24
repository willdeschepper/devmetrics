import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";

const allowedId = () => process.env.ALLOWED_GITHUB_USER_ID;

export const { handlers, auth } = NextAuth({
  trustHost: true,
  useSecureCookies: true,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    GitHub({ authorization: { params: { scope: "read:user" } }, checks: ["state", "pkce"] }),
  ],
  callbacks: {
    async signIn({ account }) {
      return Boolean(allowedId() && account?.provider === "github" &&
        account.providerAccountId === allowedId());
    },
    async jwt({ token, account }) {
      if (account?.provider === "github") token.githubId = account.providerAccountId;
      return token.githubId === allowedId() ? token : null;
    },
    async session({ session, token }) {
      // Expose no OAuth token to the client.
      if (session.user) Object.assign(session.user, { id: token.githubId });
      return session;
    },
  },
});
