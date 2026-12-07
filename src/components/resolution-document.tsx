import { Fragment } from "react";
import { diffWords, insertWords, placeSuggestions, stripLeadingLabel, suggestionClause, type Placement, type Suggestion } from "@/lib/amendment-target";
import {
  openingPhrase,
  operativeClauses,
  parseOperativeClause,
  preambulatoryClauses,
  type SubClause,
} from "@/lib/thimun";

/** The opening phrase in italics (preambulatory) or underlined (operative), the rest as typed. */
function Lead({ text, kind }: { text: string; kind: "preambulatory" | "operative" }) {
  const phrase = openingPhrase(text, kind);
  const trimmed = text.trimStart();
  if (!phrase) return <>{trimmed}</>;
  const Tag = kind === "preambulatory" ? "em" : "u";
  return (
    <>
      <Tag>{phrase}</Tag>
      {trimmed.slice(phrase.length)}
    </>
  );
}

/*
 * Labels sit inline (not in a flex column) so that highlighting and copying gives
 * "1. Calls upon …" on one line, the way it reads on screen.
 */
type Ctx = { place: Placement | null };

const ACTION_WORD: Record<Suggestion["action"], string> = { ADD: "Add", MODIFY: "Substitute", STRIKE: "Strike", INSERT: "Insert" };
const KIND_CLASS: Record<Suggestion["action"], string> = { ADD: "sugg-add", MODIFY: "sugg-modify", STRIKE: "sugg-strike", INSERT: "sugg-add" };

function Chip({ s }: { s: Suggestion }) {
  return (
    <a href={`#am-${s.id}`} className="sugg-chip">
      {s.chosen ? "★ " : ""}
      {ACTION_WORD[s.action]} · {s.reference} · {s.by}
    </a>
  );
}

function Diff({ from, to }: { from: string; to: string }) {
  return (
    <>
      {diffWords(from, to).map((d, i) =>
        d.kind === "same" ? <span key={i}>{d.text}</span> : d.kind === "del" ? <del key={i}>{d.text}</del> : <ins key={i}>{d.text}</ins>,
      )}
    </>
  );
}

function flatten(text: string, subs: SubClause[], indent = ""): string {
  return [text, ...subs.map((c) => flatten(`${indent}${c.label} ${c.text}`, c.children, indent + "    "))].join("\n");
}

function Inserted({ s, label, wrap }: { s: Suggestion; label: string; wrap: string }) {
  return (
    <div id={`am-${s.id}`} className={`${wrap} sugg sugg-add`}>
      <Chip s={s} />
      <p className="reso-line">
        <span className="reso-label">{label}</span> <ins>{stripLeadingLabel(s.text)}</ins>
      </p>
    </div>
  );
}

/** One clause or sub-clause, with any suggested change to it shown in place. */
function Node({ label, text, subs, path, depth, top, ctx }: { label: string; text: string; subs: SubClause[]; path: string; depth: number; top: boolean; ctx: Ctx }) {
  const plain = (
    <>
      <p className="reso-line">
        <span className="reso-label">{label}</span> {top ? <Lead text={text} kind="operative" /> : text}
      </p>
      <Subs items={subs} depth={depth + 1} path={path} ctx={ctx} />
    </>
  );
  const edits = ctx.place?.edits.get(path) ?? [];
  if (edits.length === 0) return plain;
  return (
    <>
      {edits.map((s) => {
        if (s.action === "STRIKE") {
          return (
            <div key={s.id} id={`am-${s.id}`} className="sugg sugg-strike">
              <Chip s={s} />
              <div className="sugg-struck">{plain}</div>
            </div>
          );
        }
        const next = s.action === "INSERT" ? (insertWords(text, s.insertAfter ?? "", s.text) ?? text) : stripLeadingLabel(s.text);
        const whole = s.action === "MODIFY" && next.includes("\n") && subs.length > 0;
        return (
          <div key={s.id} id={`am-${s.id}`} className={`sugg ${KIND_CLASS[s.action]}`}>
            <Chip s={s} />
            {whole ? (
              <p className="reso-line">
                <span className="reso-label">{label}</span> <Diff from={flatten(text, subs)} to={next} />
              </p>
            ) : (
              <>
                <p className="reso-line">
                  <span className="reso-label">{label}</span> <Diff from={text} to={next} />
                </p>
                <Subs items={subs} depth={depth + 1} path={path} ctx={ctx} />
              </>
            )}
          </div>
        );
      })}
    </>
  );
}

function Subs({ items, depth, path, ctx }: { items: SubClause[]; depth: number; path: string; ctx: Ctx }) {
  const atEnd = ctx.place?.end.get(path) ?? [];
  if (items.length === 0 && atEnd.length === 0) return null;
  const label = (s: Suggestion) => ctx.place?.labels.get(s.id) ?? "";
  return (
    <div className={`reso-subs depth-${Math.min(depth, 4)}`}>
      {items.map((s, i) => {
        const key = `${path}.${i}`;
        return (
          <Fragment key={i}>
            {(ctx.place?.before.get(key) ?? []).map((a) => <Inserted key={a.id} s={a} label={label(a)} wrap="reso-sub" />)}
            <div className="reso-sub">
              <Node label={s.label} text={s.text} subs={s.children} path={key} depth={depth} top={false} ctx={ctx} />
            </div>
          </Fragment>
        );
      })}
      {atEnd.map((a) => <Inserted key={a.id} s={a} label={label(a)} wrap="reso-sub" />)}
    </div>
  );
}

export function ResolutionDocument({
  committeeName,
  committeeCode,
  topic,
  submitter,
  coSubmitters,
  preambulatory,
  operative,
  reference,
  suggestions,
  onlyFor,
}: {
  committeeName: string;
  committeeCode?: string;
  topic: string;
  submitter: string;
  coSubmitters?: string;
  preambulatory: string;
  operative: string;
  reference?: string;
  /** Approved amendments, shown in the text as suggested changes. */
  suggestions?: Suggestion[];
  /** Show only the operative clause where this suggestion sits (a preview for chairs). */
  onlyFor?: string;
}) {
  const pre = preambulatoryClauses(preambulatory);
  const op = operativeClauses(operative).map(parseOperativeClause);
  const ctx: Ctx = { place: suggestions?.length ? placeSuggestions(op, suggestions) : null };
  const topLabel = (s: Suggestion) => ctx.place?.labels.get(s.id) ?? "";
  if (onlyFor) {
    const at = ctx.place ? suggestionClause(ctx.place, onlyFor) : null;
    if (at === null) return null;
    const keep = (k: string) => k === String(at) || k.startsWith(`${at}.`);
    const place = ctx.place!;
    const only: Placement = {
      ...place,
      edits: new Map([...place.edits].map(([k, v]) => [k, keep(k) ? v.filter((x) => x.id === onlyFor) : []])),
      before: new Map([...place.before].map(([k, v]) => [k, v.filter((x) => x.id === onlyFor)])),
      end: new Map([...place.end].map(([k, v]) => [k, v.filter((x) => x.id === onlyFor)])),
    };
    const c = at === "end" ? null : op[at];
    return (
      <div className="reso">
        <div className="reso-ops !mt-0">
          {(only.before.get(String(at)) ?? []).map((a) => <Inserted key={a.id} s={a} label={topLabel(a)} wrap="reso-op" />)}
          {c && (
            <div className="reso-op !mb-0">
              <Node label={`${(at as number) + 1}.`} text={c.text} subs={c.subs} path={String(at)} depth={0} top ctx={{ place: only }} />
            </div>
          )}
          {(only.end.get("") ?? []).map((a) => <Inserted key={a.id} s={a} label={topLabel(a)} wrap="reso-op" />)}
        </div>
      </div>
    );
  }
  const forum = committeeCode && committeeCode !== committeeName ? `${committeeName} (${committeeCode})` : committeeName;
  const committeeLine = /^the\s/i.test(committeeName) ? committeeName : `The ${committeeName}`;
  return (
    <article className="reso">
      <dl className="reso-head">
        {reference && (
          <div><dt>REFERENCE:</dt> <dd>{reference}</dd></div>
        )}
        <div><dt>FORUM:</dt> <dd>{forum}</dd></div>
        <div><dt>QUESTION OF:</dt> <dd>{topic || "—"}</dd></div>
        <div><dt>MAIN SUBMITTER:</dt> <dd>{submitter}</dd></div>
        {coSubmitters ? (
          <div><dt>CO-SUBMITTERS:</dt> <dd>{coSubmitters}</dd></div>
        ) : null}
      </dl>
      <p className="reso-committee">{committeeLine},</p>
      {pre.map((c, i) => (
        <p key={`p${i}`} className="reso-preamb" id={`pre-${i + 1}`}>
          <Lead text={c} kind="preambulatory" />
        </p>
      ))}
      <div className="reso-ops">
        {op.map((c, i) => (
          <Fragment key={`o${i}`}>
            {(ctx.place?.before.get(String(i)) ?? []).map((a) => <Inserted key={a.id} s={a} label={topLabel(a)} wrap="reso-op" />)}
            <div className="reso-op" id={`op-${i + 1}`}>
              <Node label={`${i + 1}.`} text={c.text} subs={c.subs} path={String(i)} depth={0} top ctx={ctx} />
            </div>
          </Fragment>
        ))}
        {(ctx.place?.end.get("") ?? []).map((a) => <Inserted key={a.id} s={a} label={topLabel(a)} wrap="reso-op" />)}
      </div>
      {ctx.place && ctx.place.unplaced.length > 0 && (
        <div className="sugg-unplaced">
          <p className="sugg-unplaced-title">Approved amendments whose clause couldn’t be found in the text</p>
          {ctx.place.unplaced.map((s) => (
            <div key={s.id} id={`am-${s.id}`} className={`sugg ${KIND_CLASS[s.action]}`}>
              <Chip s={s} />
              <p className="reso-line">
                <span className="font-sans text-xs font-semibold text-slate-500">{s.clause}: </span>
                {s.action === "STRIKE" ? <del>strike this clause</del> : s.action === "INSERT" ? <><ins>{s.text}</ins>{s.insertAfter ? ` after “${s.insertAfter}”` : " at the end"}</> : <ins>{s.text}</ins>}
              </p>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
