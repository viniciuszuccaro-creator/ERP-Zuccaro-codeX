import assert from 'node:assert/strict';

const mapChanges = [
  [`const MapaTempoReal = React.lazy(() => import("@/components/expedicao/MapaTempoReal"));
`, `import MapaTempoReal from "@/components/expedicao/MapaTempoReal";
`],
  [`                  <ErrorBoundary fallback={<p role="status" className="p-3 text-sm text-slate-600">Mapa em tempo real indisponível. Recarregue a página para tentar novamente.</p>}>
                    <Suspense fallback={<div className="h-40 rounded-md bg-slate-100 animate-pulse" />}>
                      <MapaTempoReal />
                    </Suspense>
                  </ErrorBoundary>
`, `                  <Suspense fallback={<div className="h-40 rounded-md bg-slate-100 animate-pulse" />}>
                    <MapaTempoReal />
                  </Suspense>
`]
];

export function restoreDashboardRealtimeMap(source) {
  for (const [reviewed, historical] of mapChanges) {
    assert.equal(source.split(reviewed).length, 2, 'Exact Dashboard map change');
    source = source.replace(reviewed, () => historical);
  }
  return source;
}
