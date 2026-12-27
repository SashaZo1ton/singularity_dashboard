import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { SINGULARITY_THRESHOLDS, type MetricId } from "@shared/sri";

const options = SINGULARITY_THRESHOLDS.flatMap(domain =>
  domain.metrics.map(metric => ({
    id: metric.id,
    label: `${domain.name} · ${metric.name}`,
    value: metric.current,
    unit: metric.unit,
  }))
);

export function ManualMetricEditor() {
  const first = options[0];
  const [metricId, setMetricId] = useState<MetricId>(first.id);
  const [value, setValue] = useState(String(first.value));
  const [source, setSource] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const utils = trpc.useUtils();
  const mutation = trpc.metrics.manualUpdate.useMutation({
    onSuccess: () => {
      void utils.metrics.current.invalidate();
      void utils.metrics.history.invalidate();
      setSource("");
      setSourceUrl("");
    },
  });
  const selected = options.find(option => option.id === metricId) ?? first;
  return (
    <section className="border border-cyan-500/15 rounded p-2.5 space-y-2">
      <p className="text-[9px] text-cyan-300 tracking-wider">
        MANUAL METRIC REVIEW
      </p>
      <p className="text-[7px] text-cyan-500/40">
        Только первичный HTTPS-источник; обновление создаёт provenance ledger и
        SRI snapshot.
      </p>
      <select
        value={metricId}
        onChange={event => {
          const id = event.target.value as MetricId;
          const option = options.find(item => item.id === id) ?? first;
          setMetricId(id);
          setValue(String(option.value));
        }}
        className="w-full bg-[#07111f] border border-cyan-500/20 px-2 py-1 text-[8px] text-cyan-200"
      >
        {options.map(option => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <div className="flex gap-1">
        <input
          type="number"
          step="any"
          value={value}
          onChange={event => setValue(event.target.value)}
          className="min-w-0 flex-1 bg-[#07111f] border border-cyan-500/20 px-2 py-1 text-[9px] text-cyan-100"
        />
        <span className="border border-cyan-500/15 px-2 py-1 text-[8px] text-cyan-500/50">
          {selected.unit}
        </span>
      </div>
      <input
        value={source}
        onChange={event => setSource(event.target.value)}
        placeholder="Издатель / первоисточник"
        className="w-full bg-[#07111f] border border-cyan-500/20 px-2 py-1 text-[8px] text-cyan-100"
      />
      <input
        value={sourceUrl}
        onChange={event => setSourceUrl(event.target.value)}
        placeholder="https://…"
        className="w-full bg-[#07111f] border border-cyan-500/20 px-2 py-1 text-[8px] text-cyan-100"
      />
      <button
        type="button"
        disabled={mutation.isPending || !source || !sourceUrl}
        onClick={() =>
          mutation.mutate({ metricId, value: Number(value), source, sourceUrl })
        }
        className="w-full border border-cyan-400/40 py-1 text-[8px] text-cyan-200 disabled:opacity-45"
      >
        {mutation.isPending ? "ПРОВЕРКА…" : "СОХРАНИТЬ ПРОВЕРЕННОЕ ЗНАЧЕНИЕ"}
      </button>
      {mutation.isError && (
        <p className="text-[8px] text-red-300">{mutation.error.message}</p>
      )}
      {mutation.isSuccess && (
        <p className="text-[8px] text-green-300">
          Значение записано в SRI ledger.
        </p>
      )}
    </section>
  );
}
