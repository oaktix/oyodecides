import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PUBLIC_ELECTIONS } from '@/data/oyo-data';
import { LGA_ELECTION_IDS, getLgaIdForElection } from '@/lib/results/active-election';
import { LgaElectionResultsView } from '@/components/public/LgaElectionResultsView';

type PageParams = { params: Promise<{ electionId: string }> };

export function generateStaticParams() {
  return Object.values(LGA_ELECTION_IDS).map((electionId) => ({ electionId }));
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { electionId } = await params;
  const election = PUBLIC_ELECTIONS.find((e) => e.id === electionId);
  return election ? { title: `${election.name} Results`, description: election.description } : {};
}

export default async function LgaElectionResultsPage({ params }: PageParams) {
  const { electionId } = await params;
  const lgaId = getLgaIdForElection(electionId);
  if (!lgaId) notFound();

  return <LgaElectionResultsView key={electionId} electionId={electionId} lgaId={lgaId} />;
}
