import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatementView } from "@/components/statement/StatementView";
import { Reveal } from "@/components/ui/Reveal";

export function RealtorStatement() {
  return (
    <div className="space-y-8">
      <Reveal>
        <PageHeader
          title="Statement"
          subtitle="Every payment you make on INSPECTRA, and the reward each one earns you."
        />
      </Reveal>
      <StatementView />
    </div>
  );
}
