"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { criarVaga, editarVaga, type VagaActionState } from "@/lib/actions/vagas";
import { getBairrosAction, criarBairroCustomAction } from "@/lib/actions/geo";
import { buttonClass } from "@/components/ui";
import { CamposEndereco } from "@/components/EnderecoVagaForm";
import type { Cidade, Bairro } from "@/lib/data/geo";
import { ESTADOS, agruparCidadesPorMacrorregiao } from "@/lib/estados";
import type { CategoriaProfissional } from "@/lib/data/profissionais";
import type { MinhaVaga } from "@/lib/data/vagas";
import { horaTermino } from "@/lib/vaga-horario";

const BAIRRO_OUTRO = "outro";

export default function NovaVagaForm({
  cidades,
  categorias,
  mode = "criar",
  vaga,
}: {
  cidades: Cidade[];
  categorias: CategoriaProfissional[];
  mode?: "criar" | "editar";
  vaga?: MinhaVaga;
}) {
  const action = mode === "editar" ? editarVaga : criarVaga;
  const [state, formAction, pending] = useActionState<VagaActionState, FormData>(action, undefined);
  const [estado, setEstado] = useState(() => cidades.find((c) => c.id === vaga?.cidade_id)?.estado ?? "");
  const [cidadeId, setCidadeId] = useState<number | "">(vaga?.cidade_id ?? "");
  const [bairros, setBairros] = useState<Bairro[]>([]);
  const [bairroSel, setBairroSel] = useState<number | "" | typeof BAIRRO_OUTRO>(vaga?.bairro_id ?? "");
  const [bairroCustomNome, setBairroCustomNome] = useState("");
  const [, startTransition] = useTransition();
  const cidadesDoEstado = cidades.filter((c) => c.estado === estado);
  const cidadesPorMacrorregiao = agruparCidadesPorMacrorregiao(cidadesDoEstado);

  useEffect(() => {
    if (!cidadeId) return;
    getBairrosAction(Number(cidadeId)).then(setBairros);
  }, [cidadeId]);

  function handleEstadoChange(value: string) {
    setEstado(value);
    setCidadeId("");
    setBairros([]);
    setBairroSel("");
  }

  function handleCidadeChange(value: string) {
    setCidadeId(value ? Number(value) : "");
    setBairros([]);
  }

  async function handleSubmit(formData: FormData) {
    if (bairroSel === BAIRRO_OUTRO && cidadeId && bairroCustomNome.trim().length >= 2) {
      const bairro = await criarBairroCustomAction(Number(cidadeId), bairroCustomNome.trim());
      formData.set("bairroId", bairro ? String(bairro.id) : "");
    } else {
      formData.set("bairroId", bairroSel === BAIRRO_OUTRO ? "" : String(bairroSel));
    }
    startTransition(() => formAction(formData));
  }

  return (
    <form
      // onSubmit (e não action=): com action o React reinicia o formulário ao terminar,
      // mesmo com erro, e as caixas de seleção voltavam pro valor antigo
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit(new FormData(e.currentTarget));
      }}
      className="flex flex-col gap-3"
    >
      {mode === "editar" && vaga && <input type="hidden" name="id" value={vaga.id} />}

      <Field label="Título da vaga (opcional)">
        <input
          name="titulo"
          maxLength={80}
          defaultValue={vaga?.titulo ?? ""}
          placeholder="Ex: Mascote Bluey — aniversário da Maria"
          className="rounded-md border border-border px-3 py-2.5 text-sm"
        />
        <span className="mt-1 block text-[11.5px] font-normal normal-case text-muted">
          Ajuda você e o profissional a identificar o evento ou o personagem. Sem título, a vaga aparece pelo nome da função.
        </span>
      </Field>

      <Field label="Função que você precisa">
        <select
          name="categoriaProfissionalId"
          required
          defaultValue={vaga?.categoria_profissional_id ?? ""}
          className="rounded-md border border-border px-3 py-2.5 text-sm"
        >
          <option value="" disabled>
            Selecione
          </option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="Estado">
          <select
            value={estado}
            onChange={(e) => handleEstadoChange(e.target.value)}
            className="rounded-md border border-border px-3 py-2.5 text-sm"
          >
            <option value="">Selecione</option>
            {ESTADOS.map((e) => (
              <option key={e.sigla} value={e.sigla}>
                {e.nome}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Cidade do evento">
          <select
            value={cidadeId}
            onChange={(e) => handleCidadeChange(e.target.value)}
            disabled={!estado}
            className="rounded-md border border-border px-3 py-2.5 text-sm disabled:opacity-50"
          >
            <option value="">{estado ? "Selecione" : "Escolha o estado primeiro"}</option>
            {[...cidadesPorMacrorregiao.entries()].map(([regiao, cidadesDaRegiao]) => (
              <optgroup key={regiao} label={regiao}>
                {cidadesDaRegiao.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {/* campo real submetido no form - o select acima só controla o estado local pra buscar bairros */}
          <input type="hidden" name="cidadeId" value={cidadeId} />
        </Field>
        <Field label="Bairro (opcional)">
          <select
            value={bairroSel}
            onChange={(e) => setBairroSel(e.target.value === BAIRRO_OUTRO ? BAIRRO_OUTRO : e.target.value ? Number(e.target.value) : "")}
            className="rounded-md border border-border px-3 py-2.5 text-sm"
          >
            <option value="">{bairros.length ? "Selecione" : "Escolha a cidade primeiro"}</option>
            {bairros.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nome}
              </option>
            ))}
            <option value={BAIRRO_OUTRO}>Outro (não está na lista)</option>
          </select>
          {bairroSel === BAIRRO_OUTRO && (
            <input
              value={bairroCustomNome}
              onChange={(e) => setBairroCustomNome(e.target.value)}
              placeholder="Digite o nome do bairro"
              className="mt-2 rounded-md border border-border px-3 py-2.5 text-sm"
            />
          )}
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantos profissionais você precisa?">
          <input
            name="vagasDesejadas"
            type="number"
            min={1}
            max={20}
            defaultValue={vaga?.vagas_desejadas ?? 1}
            required
            className="rounded-md border border-border px-3 py-2.5 text-sm"
          />
        </Field>
        <Field label="Gênero desejado pra vaga">
          <select
            name="sexoDesejado"
            defaultValue={vaga?.sexo_desejado ?? "indiferente"}
            className="rounded-md border border-border px-3 py-2.5 text-sm"
          >
            <option value="indiferente">Indiferente</option>
            <option value="feminino">Feminino</option>
            <option value="masculino">Masculino</option>
          </select>
          <p className="text-[11px] leading-snug text-muted">
            Feminino ou Masculino: só profissionais desse gênero veem a vaga. Use Indiferente pra todos.
          </p>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Data do evento">
          <input
            name="dataEvento"
            type="date"
            required
            defaultValue={vaga ? new Date(vaga.data_evento).toISOString().slice(0, 10) : undefined}
            className="rounded-md border border-border px-3 py-2.5 text-sm"
          />
        </Field>
        <Field label="Horário de início">
          <input
            name="horaInicio"
            type="time"
            required
            defaultValue={vaga?.hora_inicio.slice(0, 5)}
            className="rounded-md border border-border px-3 py-2.5 text-sm"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Horário de término">
          <input
            name="horaTermino"
            type="time"
            required
            defaultValue={vaga ? horaTermino(vaga.hora_inicio, Number(vaga.duracao_horas))?.hora : undefined}
            className="rounded-md border border-border px-3 py-2.5 text-sm"
          />
        </Field>
        <Field label="Valor do job (R$)">
          <input
            name="valor"
            type="number"
            min={0}
            step="0.01"
            placeholder="Deixe em branco para combinar"
            defaultValue={vaga?.valor ? Number(vaga.valor) : undefined}
            className="rounded-md border border-border px-3 py-2.5 text-sm"
          />
        </Field>
      </div>

      <Field label="Detalhes da vaga">
        <textarea
          name="descricao"
          rows={4}
          required
          minLength={10}
          placeholder="Ex: Festa infantil tema safári, precisamos de um ator caracterizado de leão, interação com crianças de 3 a 8 anos."
          defaultValue={vaga?.descricao}
          className="rounded-md border border-border px-3 py-2.5 text-sm"
        />
      </Field>

      <CamposEndereco endereco={vaga?.endereco} instrucoes={vaga?.endereco_instrucoes} />

      {state?.error && <p className="text-[12.5px] font-semibold text-accent-dark">{state.error}</p>}
      <button type="submit" disabled={pending} className={buttonClass("primary")}>
        {pending ? "Salvando..." : mode === "editar" ? "Salvar alterações" : "Publicar vaga"}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-bold uppercase text-muted-2">{label}</label>
      {children}
    </div>
  );
}
