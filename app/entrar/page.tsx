import Link from "next/link";
import LoginForm from "./LoginForm";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { buttonClass } from "@/components/ui";

/** Login único: o e-mail já diz se a conta é de cliente, empresa ou profissional
 * (a ação de login redireciona pro lugar certo), então não perguntamos "quem é
 * você" aqui. Quem ainda não tem conta escolhe o perfil em /cadastro. */
export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{
    googleErro?: string;
    emailConfirmado?: string;
    emailErro?: string;
    plano?: string;
    meses?: string;
  }>;
}) {
  const sp = await searchParams;

  return (
    <div className="mx-auto max-w-sm px-6 py-10">
      <h1 className="text-center text-2xl font-extrabold">Entrar na sua conta</h1>
      <p className="mt-2 text-center text-[13.5px] leading-relaxed text-muted">
        Use o e-mail e a senha do seu cadastro. Você é cliente, empresa ou profissional? A gente leva você para o lugar certo.
      </p>

      {sp.googleErro && (
        <p className="mt-4 rounded-lg border border-danger/30 bg-danger-soft p-2.5 text-center text-[12px] text-danger-dark">
          Não deu pra continuar com o Google agora. Entre com e-mail e senha.
        </p>
      )}
      {sp.emailConfirmado && (
        <p className="mt-4 rounded-lg border border-ok/30 bg-ok-soft p-2.5 text-center text-[12px] text-ok">
          E-mail confirmado com sucesso! Pode entrar normalmente.
        </p>
      )}
      {sp.emailErro && (
        <p className="mt-4 rounded-lg border border-danger/30 bg-danger-soft p-2.5 text-center text-[12px] text-danger-dark">
          Esse link de confirmação é inválido ou expirou.
        </p>
      )}

      <div className="mt-5 rounded-xl border border-border bg-surface p-5">
        <LoginForm planoIntencao={sp.plano} mesesIntencao={sp.meses} />
        <GoogleAuthButton tipo="entrar" label="Entrar com Google" />
      </div>

      <div className="mt-6 rounded-xl border border-border bg-surface-alt p-5 text-center">
        <p className="text-[14px] font-extrabold">Ainda não tem conta?</p>
        <p className="mt-1 text-[12.5px] text-muted">É grátis e leva 1 minuto. Você escolhe se é cliente, empresa ou profissional.</p>
        <Link href="/cadastro" className={`${buttonClass("secondary")} mt-3 w-full border-accent text-accent-dark`}>
          Cadastre-se grátis
        </Link>
      </div>
    </div>
  );
}
