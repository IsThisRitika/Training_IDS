import { getMitreMappings } from "../../lib/mitreMapping";

function MitreTechniqueTags({ event }) {
  const mappings = getMitreMappings(event);

  if (mappings.length === 0) {
    return (
      <span className="text-[11px] text-slate-500">
        No direct ATT&CK technique match. Retain as a security indicator.
      </span>
    );
  }

  return (
    <div
      className="mt-2 flex flex-wrap gap-1.5"
      aria-label="MITRE ATT&CK mappings"
    >
      {mappings.map((item) => (
        <a
          key={item.id}
          href={`https://attack.mitre.org/techniques/${item.id.replace(".", "/")}/`}
          target="_blank"
          rel="noreferrer"
          title={`${item.tactic} · ${item.confidence} confidence. ${item.note}`}
          className="inline-flex items-center gap-1 rounded border border-violet-800/70 bg-violet-950/40 px-2 py-1 font-mono text-[10px] text-violet-200 hover:bg-violet-900/60"
        >
          <span>{item.id}</span>
          <span className="font-sans text-violet-300">
            {item.name}
          </span>
        </a>
      ))}

      <span className="self-center text-[10px] text-slate-500">
        ATT&CK mapping is an investigative lead, not proof of compromise.
      </span>
    </div>
  );
}

export default MitreTechniqueTags;