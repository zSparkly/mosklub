"use client";

import {
  BadgeCheck,
  Ban,
  Check,
  X,
} from "lucide-react";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRouter } from "@/i18n/navigation";
import type { VerificationQueueRow } from "@/lib/db/queries";
import {
  RANKS,
  rankScore,
  type RankSlug,
} from "@/lib/game-data";

export function ModVerifications({
  initialRows,
}: {
  initialRows: VerificationQueueRow[];
}) {
  const locale = useLocale();
  const [guardianReviewed, setGuardianReviewed] = useState(false);
  const router = useRouter();

  const [rows, setRows] =
    useState(initialRows);
  useEffect(() => { setRows(initialRows); }, [initialRows]);

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [name, setName] =
    useState("");

  const [mrId, setMrId] =
    useState("");

  const [rank, setRank] =
    useState<RankSlug>("diamond");

  const [rejectionReason, setRejectionReason] =
    useState("");

  const [submitting, setSubmitting] =
    useState(false);

  const selected =
    rows.find(
      (player) =>
        player.id === selectedId,
    ) ?? null;

  function openReview(
    playerId: string,
  ) {
    setSelectedId(playerId);
    setGuardianReviewed(false);

    setName("");
    setMrId("");
    setRank("diamond");
    setRejectionReason("");
  }

  function closeReview() {
    setSelectedId(null);

    setName("");
    setMrId("");
    setRank("diamond");
    setRejectionReason("");
  }

  function removePlayer(
    playerId: string,
  ) {
    setRows((current) =>
      current.filter(
        (player) =>
          player.id !== playerId,
      ),
    );

    closeReview();

    router.refresh();
  }

  async function approve() {
    if (
      !selected ||
      submitting
    ) {
      return;
    }

    const cleanName =
      name.trim();

    const cleanMrId =
      mrId.trim();

    if (!cleanName) {
      toast.error(
        "Informe o nick oficial do jogador.",
      );

      return;
    }

    if (
      !/^\d{6,12}$/.test(
        cleanMrId,
      )
    ) {
      toast.error(
        "O UID deve ter de 6 a 12 dígitos.",
      );

      return;
    }

    setSubmitting(true);

    try {
      const response =
        await fetch(
          `/api/mod/verifications/${selected.id}`,
          {
            method: "PATCH",

            headers: {
              "content-type":
                "application/json",
            },

            body: JSON.stringify({
              action:
                "approve",

              name:
                cleanName,

              mrId:
                cleanMrId,

              rank,
              guardianAuthorizationReviewed: guardianReviewed,
            }),
          },
        );

      const body =
        (await response
          .json()
          .catch(
            () => ({}),
          )) as {
          error?: string;
        };

      if (response.ok) {
        toast.success(
          "Conta aprovada com sucesso.",
        );

        removePlayer(
          selected.id,
        );

        return;
      }

      if (
        body.error ===
        "mr_id_taken"
      ) {
        toast.error(
          "Esse UID já está vinculado a outra conta.",
        );

        return;
      }

      if (
        body.error ===
        "not_pending"
      ) {
        toast.error(
          "Essa solicitação já foi resolvida por outro moderador.",
        );

        removePlayer(
          selected.id,
        );

        return;
      }

      if (
        body.error ===
        "invalid_mr_id"
      ) {
        toast.error(
          "UID do Marvel Rivals inválido.",
        );

        return;
      }

      if (
        body.error ===
        "invalid_rank"
      ) {
        toast.error(
          "Peak Rank inválido.",
        );

        return;
      }

      toast.error(
        "Não foi possível aprovar a conta.",
      );
    } catch {
      toast.error(
        "Não foi possível conectar ao servidor.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function reject() {
    if (
      !selected ||
      submitting
    ) {
      return;
    }

    const reason =
      rejectionReason.trim();

    if (!reason) {
      toast.error(
        "Informe o motivo da rejeição.",
      );

      return;
    }

    setSubmitting(true);

    try {
      const response =
        await fetch(
          `/api/mod/verifications/${selected.id}`,
          {
            method: "PATCH",

            headers: {
              "content-type":
                "application/json",
            },

            body: JSON.stringify({
              action:
                "reject",

              reason,
            }),
          },
        );

      const body =
        (await response
          .json()
          .catch(
            () => ({}),
          )) as {
          error?: string;
        };

      if (response.ok) {
        toast.success(
          "Verificação rejeitada.",
        );

        removePlayer(
          selected.id,
        );

        return;
      }

      if (
        body.error ===
        "not_pending"
      ) {
        toast.error(
          "Essa solicitação já foi resolvida por outro moderador.",
        );

        removePlayer(
          selected.id,
        );

        return;
      }

      toast.error(
        "Não foi possível rejeitar a verificação.",
      );
    } catch {
      toast.error(
        "Não foi possível conectar ao servidor.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="border-border/70 overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow className="bg-(--dash-s2) hover:bg-(--dash-s2)">
              <TableHead>
                Jogador
              </TableHead>

              <TableHead className="hidden sm:table-cell">
                mosKlub ID
              </TableHead>

              <TableHead className="hidden md:table-cell">
                Função
              </TableHead>

              <TableHead className="hidden md:table-cell">
                Solicitado
              </TableHead>

              <TableHead className="text-right" />
            </TableRow>
          </TableHeader>

          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-muted-foreground py-10 text-center"
                >
                  Nenhuma verificação
                  pendente.
                </TableCell>
              </TableRow>
            ) : (
              rows.map(
                (player) => (
                  <TableRow
                    key={
                      player.id
                    }
                  >
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">
                          {player.nickname ??
                            "Sem apelido"}
                        </span>

                        <span className="text-muted-foreground text-xs">
                          Aguardando
                          validação
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="hidden font-mono text-sm sm:table-cell">
                      {
                        player.mosklubId
                      }
                    </TableCell>

                    <TableCell className="hidden md:table-cell">
                      {
                        player.playRole
                      }
                    </TableCell>

                    <TableCell className="text-muted-foreground hidden tabular-nums md:table-cell">
                      {player.requestedAt
                        ? new Date(
                            player.requestedAt,
                          ).toLocaleString(
                            locale,
                            {
                              day:
                                "2-digit",

                              month:
                                "2-digit",

                              hour:
                                "2-digit",

                              minute:
                                "2-digit",
                            },
                          )
                        : "—"}
                    </TableCell>

                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        className="h-8"
                        variant={
                          selectedId ===
                          player.id
                            ? "secondary"
                            : "default"
                        }
                        onClick={() =>
                          openReview(
                            player.id,
                          )
                        }
                      >
                        Revisar
                      </Button>
                    </TableCell>
                  </TableRow>
                ),
              )
            )}
          </TableBody>
        </Table>
      </div>

      {selected && (
        <Dialog open={!!selected} onOpenChange={(open) => { if (!open && !submitting) closeReview(); }}>
        <DialogContent showCloseButton={false} className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <BadgeCheck className="size-5" />

                <DialogTitle className="font-semibold">
                  Revisar verificação
                </DialogTitle>
              </div>

              <DialogDescription className="text-muted-foreground mt-1 text-sm">
                {selected.nickname ??
                  "Sem apelido"}{" "}
                ·{" "}
                <span className="font-mono">
                  {
                    selected.mosklubId
                  }
                </span>
              </DialogDescription>
            </div>

            <Button
              type="button"
              aria-label="Fechar revisão"
              variant="ghost"
              size="icon"
              disabled={
                submitting
              }
              onClick={
                closeReview
              }
            >
              <X className="size-4" />
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="verification-name"
                className="text-sm font-medium"
              >
                Nick oficial in-game
              </label>

              <Input
                id="verification-name"
                value={name}
                maxLength={100}
                placeholder="Ex.: Shuuw"
                disabled={
                  submitting
                }
                onChange={(event) =>
                  setName(
                    event.target.value,
                  )
                }
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="verification-mr-id"
                className="text-sm font-medium"
              >
                Marvel Rivals UID
              </label>

              <Input
                id="verification-mr-id"
                value={mrId}
                inputMode="numeric"
                maxLength={12}
                placeholder="Ex.: 123456789"
                disabled={
                  submitting
                }
                onChange={(event) =>
                  setMrId(
                    event.target.value.replace(
                      /\D/g,
                      "",
                    ),
                  )
                }
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="verification-rank"
                className="text-sm font-medium"
              >
                Peak Rank
              </label>

              <select
                id="verification-rank"
                value={rank}
                disabled={
                  submitting
                }
                onChange={(event) =>
                  setRank(
                    event.target
                      .value as RankSlug,
                  )
                }
                className="border-input bg-background ring-offset-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {RANKS.map(
                  (item) => (
                    <option
                      key={
                        item.slug
                      }
                      value={
                        item.slug
                      }
                    >
                      {
                        item.label
                      }
                    </option>
                  ),
                )}
              </select>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">
                Rank Score
              </p>

              <div className="bg-muted/50 flex h-9 items-center rounded-md border px-3 text-sm font-semibold tabular-nums">
                {rankScore(
                  rank,
                )}

                <span className="text-muted-foreground ml-2 font-normal">
                  automático
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6">
            {selected.participationAgeBand === "16_17" && (
              <label className="mb-4 flex items-start gap-3 text-sm">
                <input type="checkbox" checked={guardianReviewed} disabled={submitting}
                  onChange={(event) => setGuardianReviewed(event.target.checked)} />
                Confirmei diretamente com o responsável legal, por atendimento privado, a autorização de participação deste adolescente (16 ou 17 anos). A declaração do jogador sozinha não é suficiente.
              </label>
            )}
            <p className="mb-3 text-sm text-muted-foreground">Faixa declarada: {selected.participationAgeBand === "18_PLUS" ? "18 anos ou mais" : selected.participationAgeBand === "16_17" ? "16 ou 17 anos" : "Não informada — solicite nova verificação"}. Não solicite documentos em canais públicos.</p>
            <Button
              type="button"
              disabled={
                submitting
              }
              onClick={
                approve
              }
            >
              <Check className="size-4" />

              {submitting
                ? "Processando..."
                : "Aprovar conta"}
            </Button>
          </div>

          <div className="border-border/70 mt-6 border-t pt-5">
            <div className="mb-3 flex items-center gap-2">
              <Ban className="text-destructive size-4" />

              <h3 className="text-sm font-semibold">
                Rejeitar verificação
              </h3>
            </div>

            <div className="flex flex-col gap-3 md:flex-row">
              <Input
                value={
                  rejectionReason
                }
                placeholder="Motivo da rejeição"
                disabled={
                  submitting
                }
                onChange={(event) =>
                  setRejectionReason(
                    event.target.value,
                  )
                }
              />

              <Button
                type="button"
                variant="destructive"
                disabled={
                  submitting ||
                  !rejectionReason.trim()
                }
                onClick={
                  reject
                }
              >
                <Ban className="size-4" />
                Rejeitar
              </Button>
            </div>
          </div>
        </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
