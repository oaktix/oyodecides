import { redirect } from 'next/navigation';

// Agents sign in through the portal, which opens their polling unit console
export default function FieldAgentPage() {
  redirect('/portal');
}
