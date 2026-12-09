"use client";

import { useActionState, useEffect } from "react";
import { enviarPostInstagram, type MoedasActionState } from "@/lib/actions/moedas";
import { toast } from "@/lib/toast";

export default function EnviarPostForm() {
  const [state, action, pending] = useActionState<MoedasActionState, FormData>(enviarPostInstagram, undefined);
  useEffect(() => {
    if (state?.success) toast("Post enviado para análise");
  }, [state]);
  return (
    <form action={action} className="mt-3">
      <label htmlFor="link-post" className="block text-[12.5px] font-bold">
        Link do post, reel ou vídeo
      </label>
      <div className="mt-1.5 flex flex-wrap gap-2">
        <input
          id="link-post"
          name="link"
          type="url"
          required
          placeholder="https://www.instagram.com/reel/…"
          className="min-w-0 flex-1 basis-64 rounded-lg border border-border bg-surface px-3 py-2 text-[14px]"
        />
        <button
          disabled={pending}
          className="rounded-full bg-accent px-5 py-2 text-[13.5px] font-bold text-white transition-transform active:scale-[0.97] disabled:opacity-60"
        >
          {pending ? "Enviando…" : "Enviar para análise"}
        </button>
      </div>
      {state?.error && <p role="alert" className="mt-2 text-[12.5px] font-semibold text-danger-dark">{state.error}</p>}
      {state?.success && <p className="mt-2 text-[12.5px] font-semibold text-ok">{state.success}</p>}
    </form>
  );
}
