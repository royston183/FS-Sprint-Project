import { Link } from '@/lib/client/nav';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { CatalogNode } from '@/config/catalog';
import { NodeIcon } from './icons';

export function Tile({ node, href }: { node: CatalogNode; href: string }) {
  const count = node.children?.length ?? 0;
  return (
    <Link className={`tile ${node.type}`} href={href}>
      <span className="tile-top"><span className="tile-icon"><NodeIcon node={node} size={21} /></span>{node.type === 'folder' && <span className="tile-count">{count} {count === 1 ? 'item' : 'items'}</span>}</span>
      <span className="tile-title">{node.title}</span>
      <span className="tile-desc">{node.description}</span>
      <span className="tile-foot"><span className="tile-tag">{node.type === 'folder' ? 'Folder' : node.type === 'settings' ? 'Workspace' : 'Application'}</span>{node.type === 'folder' ? <ArrowRight size={16} /> : <ArrowUpRight size={16} />}</span>
    </Link>
  );
}
