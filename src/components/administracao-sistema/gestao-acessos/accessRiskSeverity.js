const severityClasses = {
  baixo: "bg-emerald-100 text-emerald-700 border-emerald-200",
  medio: "bg-amber-100 text-amber-700 border-amber-200",
  alto: "bg-orange-100 text-orange-700 border-orange-200",
  critico: "bg-red-100 text-red-700 border-red-200",
};

const feminineLevels = new Map([
  ["baixa", "baixo"],
  ["media", "medio"],
  ["alta", "alto"],
  ["critica", "critico"],
]);

export function accessRiskSeverityClass(value) {
  const normalized = value.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const level = feminineLevels.get(normalized) ?? normalized;
  return Object.hasOwn(severityClasses, level)
    ? severityClasses[level]
    : "bg-slate-100 text-slate-700 border-slate-200";
}
