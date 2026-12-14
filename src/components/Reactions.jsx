// Row of emoji buttons with counts; tap to add / remove your reaction.
export default function Reactions({ emojis, reactions, onReact }) {
  return (
    <div className="reactions">
      {emojis.map((e) => {
        const r = reactions[e] || { count: 0, mine: false };
        return (
          <button key={e} className={"react" + (r.mine ? " on" : "")} onClick={() => onReact(e)}>
            <span>{e}</span>
            {r.count > 0 && <b>{r.count}</b>}
          </button>
        );
      })}
    </div>
  );
}

export function totalReactions(reactions) {
  return Object.values(reactions).reduce((n, r) => n + r.count, 0);
}
