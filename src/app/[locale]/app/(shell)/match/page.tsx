import { MatchView } from "@/components/match/match-view";

export default async function MatchPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  return <MatchView id={id} />;
}
