import { NextRequest, NextResponse } from "next/server";
import { COOKIE_INDICACAO } from "@/lib/data/moedas";

/** Link de indicação: guarda o código por 30 dias e manda pra home.
 * O cookie só vira indicação se a pessoa criar conta (ver registrarOrigemDoCadastro). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const limpo = codigo.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  const res = NextResponse.redirect(new URL("/", request.url));
  if (limpo.length >= 6) {
    res.cookies.set(COOKIE_INDICACAO, limpo, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}
