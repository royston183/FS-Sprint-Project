import { ArrowLeft } from 'lucide-react';
import { useRouter } from '@/lib/client/nav';
import { appById, sectionById } from '@/fx/registry';

/**
 * What every screen shows in phase 1: its identity from the registry and a note that the functionality comes later.
 * Each screen has its own folder under fx/screens/<office>/<slug>/ and replaces this component when it is built.
 */
export function PlaceholderScreen({ screenId }: { screenId: string }) {
  const router = useRouter();
  const app = appById(screenId);
  if (!app) return null;
  const section = sectionById(app.section);
  return (
    <>
      <div className="fx-heading">
        <div><span className="eyebrow">{section?.title ?? ''}</span><h1>{app.name}</h1><p>{app.description}</p></div>
        <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
      </div>
      <section className="panel fx-placeholder" aria-label={`${app.name} placeholder`}>
        <dl>
          <dt>Screen ID</dt><dd><span className="fx-id">{app.id}</span></dd>
          <dt>Name</dt><dd>{app.name}</dd>
          <dt>Section</dt><dd>{section?.title}</dd>
        </dl>
        <p className="fx-note">This screen is a placeholder. Its detailed functionality will be added in a later phase.</p>
      </section>
    </>
  );
}
