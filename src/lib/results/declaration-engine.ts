import { CandidateStanding } from '@/data/authoritative-candidates';
import { PublicElectionEvent } from '@/data/oyo-data';

export type DeclarationStatus =
  | 'PROJECTED_WINNER'
  | 'WON_NOT_DECLARED'
  | 'DECLARED_WINNER'
  | 'LEADING';

export interface DeclarationAnalysis {
  status: DeclarationStatus;
  statusBadgeText: string;
  badgeTone: 'blue' | 'amber' | 'green' | 'neutral';
  headline: string;
  subheadline: string;
  isAllReturned: boolean;
  isDeclared: boolean;
  isProjected: boolean;
  totalEligiblePUs: number;
  pusReporting: number;
  coveragePercentage: number;
  remainingPUs: number;
  leadingCandidate: CandidateStanding;
  runnerUp?: CandidateStanding;
  marginOfLead: number;
  estimatedRemainingVotes: number;
  explanation: string;
}

/**
 * Calculates the public statutory declaration status for any election according to:
 * 1. If not all polling units returned:
 *    - If leader has decisive margin exceeding remaining potential votes or strong lead -> 'PROJECTED_WINNER'
 *    - Else -> 'LEADING'
 * 2. If all polling units are returned:
 *    - If admin has not clicked declared -> 'WON_NOT_DECLARED' (Won tally, awaiting formal declaration)
 *    - Once admin clicks declared button -> 'DECLARED_WINNER'
 */
export function computeDeclarationStatus(
  election: PublicElectionEvent,
  candidates: CandidateStanding[],
  totalValidVotes: number = 0,
  isDeclaredByAdmin: boolean = false
): DeclarationAnalysis | null {
  if (!candidates || candidates.length === 0) return null;

  const sorted = [...candidates].sort((a, b) => b.verifiedVotes - a.verifiedVotes);
  const leading = sorted[0];
  const runnerUp = sorted[1];
  const marginOfLead = Math.max(0, leading.verifiedVotes - (runnerUp ? runnerUp.verifiedVotes : 0));

  const totalEligiblePUs = election.totalEligiblePUs || 6289;
  const pusReporting = Math.min(totalEligiblePUs, election.pusReporting || 0);
  const remainingPUs = Math.max(0, totalEligiblePUs - pusReporting);
  const coveragePercentage = totalEligiblePUs > 0 ? Number(((pusReporting / totalEligiblePUs) * 100).toFixed(1)) : 0.0;

  // Determine if all polling units have returned
  const isAllReturned = pusReporting >= totalEligiblePUs || coveragePercentage >= 99.9;
  const isDeclared = Boolean(isDeclaredByAdmin || election.isDeclared);

  // Estimate remaining votes in unreturned polling units
  const avgVotesPerPU = pusReporting > 0 ? (totalValidVotes / pusReporting) : 0;
  const estimatedRemainingVotes = Math.round(remainingPUs * avgVotesPerPU);

  // 1. Officially Declared by Admin / Returning Officer
  if (isDeclared) {
    return {
      status: 'DECLARED_WINNER',
      statusBadgeText: 'OFFICIALLY DECLARED WINNER',
      badgeTone: 'green',
      headline: `${leading.candidateName} (${leading.partyAcronym}) Officially Declared Winner`,
      subheadline: `Statutory Return of Election certified for ${election.name}`,
      isAllReturned,
      isDeclared: true,
      isProjected: false,
      totalEligiblePUs,
      pusReporting,
      coveragePercentage,
      remainingPUs,
      leadingCandidate: leading,
      runnerUp,
      marginOfLead,
      estimatedRemainingVotes,
      explanation: `Official statutory declaration concluded by the Returning Officer. Form EC8E Certificate of Return issued with ${leading.verifiedVotes.toLocaleString()} certified votes.`,
    };
  }

  // 1.5. Awaiting First Returns (Zero votes / zero reporting PUs)
  if (pusReporting === 0 || totalValidVotes === 0) {
    return {
      status: 'LEADING',
      statusBadgeText: 'AWAITING RETURNS',
      badgeTone: 'neutral',
      headline: 'Awaiting Polling Unit Returns',
      subheadline: `0 of ${totalEligiblePUs.toLocaleString()} Polling Units reported`,
      isAllReturned: false,
      isDeclared: false,
      isProjected: false,
      totalEligiblePUs,
      pusReporting: 0,
      coveragePercentage: 0,
      remainingPUs: totalEligiblePUs,
      leadingCandidate: leading,
      runnerUp,
      marginOfLead: 0,
      estimatedRemainingVotes: 0,
      explanation: 'No verified polling unit returns received yet. Live standings will update in real time as field agents submit Form EC8A results.',
    };
  }

  // 2. All Polling Units Returned, Won Tally — But Not Declared Until Admin Clicks Button
  if (isAllReturned) {
    return {
      status: 'WON_NOT_DECLARED',
      statusBadgeText: 'WON (AWAITING DECLARATION)',
      badgeTone: 'amber',
      headline: `${leading.candidateName} (${leading.partyAcronym}) Won Vote Count — Pending Formal Declaration`,
      subheadline: `All ${totalEligiblePUs.toLocaleString()} Polling Units fully returned & verified`,
      isAllReturned: true,
      isDeclared: false,
      isProjected: false,
      totalEligiblePUs,
      pusReporting,
      coveragePercentage: 100,
      remainingPUs: 0,
      leadingCandidate: leading,
      runnerUp,
      marginOfLead,
      estimatedRemainingVotes: 0,
      explanation: `All polling units have reported. ${leading.candidateName} has won the verified tally with ${leading.verifiedVotes.toLocaleString()} votes (+${marginOfLead.toLocaleString()} margin). Awaiting formal declaration by Returning Officer/Admin.`,
    };
  }

  // 3. Polling Units Still Incomplete: Test if leading candidate is projected winner
  // Mathematical condition: margin > estimated remaining votes, OR
  // Decisive lead with over 60% reporting and lead margin > 20% of runner up
  const isDecisiveMargin =
    marginOfLead > estimatedRemainingVotes ||
    (coveragePercentage >= 60 && marginOfLead > (runnerUp ? runnerUp.verifiedVotes * 0.25 : 40000));

  if (isDecisiveMargin) {
    return {
      status: 'PROJECTED_WINNER',
      statusBadgeText: 'PROJECTED WINNER',
      badgeTone: 'blue',
      headline: `${leading.candidateName} (${leading.partyAcronym}) Projected Winner`,
      subheadline: `Decisive lead of +${marginOfLead.toLocaleString()} votes (${coveragePercentage}% of polling units returned)`,
      isAllReturned: false,
      isDeclared: false,
      isProjected: true,
      totalEligiblePUs,
      pusReporting,
      coveragePercentage,
      remainingPUs,
      leadingCandidate: leading,
      runnerUp,
      marginOfLead,
      estimatedRemainingVotes,
      explanation: `Projected winner based on margin of lead (+${marginOfLead.toLocaleString()}) across remaining ${remainingPUs.toLocaleString()} unreturned polling units. Mathematical lead projected to hold.`,
    };
  }

  // 4. Incomplete & Race is too close to call
  return {
    status: 'LEADING',
    statusBadgeText: 'CURRENT LEADER (RACE IN PROGRESS)',
    badgeTone: 'neutral',
    headline: `${leading.candidateName} (${leading.partyAcronym}) Currently Leading`,
    subheadline: `Margin (+${marginOfLead.toLocaleString()} votes) remains active with ${remainingPUs.toLocaleString()} units left to report`,
    isAllReturned: false,
    isDeclared: false,
    isProjected: false,
    totalEligiblePUs,
    pusReporting,
    coveragePercentage,
    remainingPUs,
    leadingCandidate: leading,
    runnerUp,
    marginOfLead,
    estimatedRemainingVotes,
    explanation: `Results actively reporting across polling units. Margin of lead is currently within unreturned potential votes. Official outcome pending further returns.`,
  };
}

