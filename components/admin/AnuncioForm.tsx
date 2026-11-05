"use client";

import { useActionState, useTransition } from "react";
import { salvarAnuncio, type AnuncioFormState } from "@/lib/actions/anuncios";
import { LOCAIS_ANUNCIO, type LocalAnuncio } from "@/lib/anuncios";
import type { AnuncioAdmin } from "@/lib/data/anuncios";
import ImageFieldUpload from "@/components/ImageFieldUpload";
import { buttonClass } from "@/components/ui";

const campo =
  "w-full rounded-lg border border-border-strong bg-surface px-3 py-2.5 text-[16px] sm:text-[14px]";
const rotulo = "text-[12px] font-semibold text-muted";

export default function AnuncioForm({ anuncio }: { anuncio?: AnuncioAdmin }) {
  const [state, action, pending] = useActionState<AnuncioFormState, FormData>(
    salvarAnuncio,
    undefined,
  );
  const [, startTransition] = useTransition();
  const locais: LocalAnuncio[] =
    anuncio?.locais ?? (Object.keys(LOCAIS_ANUNCIO) as LocalAnuncio[]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-surface p-5"
    >
      {anuncio && <input type="hidden" name="id" value={anuncio.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="anunciante" className={rotulo}>
            Anunciante
          </label>
          <input
            id="anunciante"
            name="anunciante"
            required
            maxLength={80}
            defaultValue={anuncio?.anunciante}
            className={campo}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="botaoLabel" className={rotulo}>
            Texto do botão
          </label>
          <input
            id="botaoLabel"
            name="botaoLabel"
            maxLength={40}
            defaultValue={anuncio?.botao_label ?? "Saiba mais"}
            className={campo}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="titulo" className={rotulo}>
          Título
        </label>
        <input
          id="titulo"
          name="titulo"
          required
          maxLength={120}
          defaultValue={anuncio?.titulo}
          className={campo}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="texto" className={rotulo}>
          Texto curto (até 240 letras)
        </label>
        <textarea
          id="texto"
          name="texto"
          rows={3}
          maxLength={240}
          defaultValue={anuncio?.texto ?? ""}
          className={campo}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="url" className={rotulo}>
          Link do anúncio (começa com https://)
        </label>
        <input
          id="url"
          name="url"
          type="url"
          required
          maxLength={500}
          defaultValue={anuncio?.url}
          placeholder="https://"
          className={campo}
        />
      </div>

      <ImageFieldUpload
        name="imagem"
        label="Imagem (opcional)"
        initialUrl={anuncio?.imagem}
        targetWidth={1200}
        targetHeight={675}
        hint="ou arraste a imagem aqui — recomendado 1200×675px (formato 16:9)"
      />

      <fieldset className="flex flex-col gap-2">
        <legend className={`${rotulo} mb-1`}>Onde aparece</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.entries(LOCAIS_ANUNCIO) as [LocalAnuncio, string][]).map(
            ([valor, nome]) => (
              <label
                key={valor}
                className="flex min-h-11 items-center gap-2.5 rounded-lg border border-border px-3 text-[14px]"
              >
                <input
                  type="checkbox"
                  name="locais"
                  value={valor}
                  defaultChecked={locais.includes(valor)}
                  className="h-4 w-4 accent-[var(--color-accent)]"
                />
                {nome}
              </label>
            ),
          )}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="inicioEm" className={rotulo}>
            Entra no ar em (opcional)
          </label>
          <input
            id="inicioEm"
            name="inicioEm"
            type="date"
            defaultValue={anuncio?.inicio_em ?? ""}
            className={campo}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="fimEm" className={rotulo}>
            Sai do ar depois de (opcional)
          </label>
          <input
            id="fimEm"
            name="fimEm"
            type="date"
            defaultValue={anuncio?.fim_em ?? ""}
            className={campo}
          />
        </div>
      </div>

      {state?.error && (
        <p className="text-[13px] font-semibold text-danger-dark">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className={`${buttonClass("primary")} self-start`}
      >
        {pending
          ? "Salvando..."
          : anuncio
            ? "Salvar alterações"
            : "Criar anúncio"}
      </button>
    </form>
  );
}
