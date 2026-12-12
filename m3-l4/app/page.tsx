import { Chat } from '@/components/chat';

export default async function Page({ searchParams }: { searchParams: Promise<{ md?: string }> }) {
  const { md } = await searchParams;
  return (
    <main>
      <h1>Trip copilot</h1>
      <Chat mode={md === 'naive' ? 'naive' : 'blocks'} />
    </main>
  );
}
