import { FX_APPS, FX_SECTIONS, type FxSectionId } from '@/fx/registry';

/**
 * The declarative flow of the application: four phases, each with the screens of one section as its steps.
 * Steps are read from the registry, so a screen added there shows here without further work.
 * Every step is labelled "Planned": in phase 1 the screens are placeholders.
 */
const PHASES: readonly { section: FxSectionId; title: string; summary: string }[] = [
  { section: 'front-office', title: 'Request and approve', summary: 'The business unit raises a hedge request, a deal approver decides on it, and the requester confirms it once the deal is done.' },
  { section: 'mid-office', title: 'Execute and confirm', summary: 'Approved requests go to 360T for execution; the mid office confirms deals, terminations and settlements and monitors progress.' },
  { section: 'back-office', title: 'Book, settle and value', summary: 'The back office creates the deals, settles with the banks, corrects entries, terminates, values and tracks payments.' },
  { section: 'reporting', title: 'Report and monitor', summary: 'Open positions, hedge requests and settlements, visible to every office.' }
];

export default function HowItWorks() {
  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">FX Structure</span>
          <h1>How it works</h1>
          <p>The foreign exchange deal cycle in four phases, and the screen that belongs to each step. Screens are planned; their functionality comes in later phases.</p>
        </div>
      </div>
      <div className="fx-flow">
        {PHASES.map((phase, i) => (
          <section key={phase.section} className="panel fx-phase" aria-label={phase.title}>
            <div className="fx-phase-head"><span className="fx-phase-no">{i + 1}</span><h2>{phase.title}</h2></div>
            <p>{FX_SECTIONS.find(s => s.id === phase.section)?.title}: {phase.summary}</p>
            <ol className="fx-steps">
              {FX_APPS.filter(a => a.section === phase.section && a.active).sort((a, b) => a.sequence - b.sequence).map(a => (
                <li key={a.id} className="fx-step">
                  <span className="fx-id">{a.id}</span>
                  <span className="fx-step-text">
                    <span className="fx-step-name"><b>{a.name}</b><span className="fx-planned">Planned</span></span>
                    <small>{a.description}</small>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
