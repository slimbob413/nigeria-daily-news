import type { TrendCluster } from "@newsroom/core";
import Link from "next/link";

interface TrendingSidebarProps {
  clusters: TrendCluster[];
  max?: number;
}

export function TrendingSidebar({ clusters, max = 5 }: TrendingSidebarProps) {
  const topClusters = clusters.slice(0, max);

  if (topClusters.length === 0) {
    return null;
  }

  return (
    <aside className="trending-sidebar">
      <div className="trending-sidebar__header">
        <h3>Trending Now</h3>
        <Link href="/trending" className="trending-sidebar__see-all">
          See all
        </Link>
      </div>
      <ol className="trending-sidebar__list">
        {topClusters.map((cluster, i) => (
          <li key={cluster.id} className="trending-sidebar__item">
            <span className="trending-sidebar__rank">{i + 1}</span>
            <div>
              <span className="trending-sidebar__label">{cluster.label}</span>
              <span className="trending-sidebar__keywords">
                {cluster.keywords.slice(0, 3).join(", ")}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </aside>
  );
}
