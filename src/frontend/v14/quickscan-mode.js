// @ts-nocheck
/**
 * Welke vragenlijst en welk rapport de Quickscan gebruikt. De schermen van V14.1 praten alleen met dit object,
 * zodat dezelfde schermen op de huidige vragenlijst (2.3.6, live server) en op de volgende (2.3.7 / rapport 2.4.1) werken.
 *  - live: de regels van de live server (engine.ts); het resultaat op het scherm gebruikt de voorbereide weergave 2.4.0
 *    van exact dezelfde berekening. De server maakt en bewaart het rapport zelf.
 *  - next: de volgende versie, met verzending; alleen na activering (src/lib/quickscanActivation.ts).
 *  - test: de volgende versie op ?versie=nieuw, uitsluitend lokaal, zonder persoonsgegevens en zonder verzending.
 */
import { ACTIVE_QUICKSCAN } from "../../lib/quickscanActivation";
import { resolveAcuteSafety } from "../../../supabase/functions/_shared/quickscan/safety239";

export const STORE_NAMES = { live: "dimac-quickscan-v14", next: "dimac-quickscan-v14-237", test: "dimac-quickscan-v14-test" };
export const modeId = (search, active = ACTIVE_QUICKSCAN) =>
  new URLSearchParams(search).get("versie") === "nieuw" ? "test" : active === "next-2.3.7" ? "next" : "live";

export async function loadMode14(search = location.search, active = ACTIVE_QUICKSCAN) {
  const id = modeId(search, active);
  const base = { id, storeName: STORE_NAMES[id], submits: id !== "test", shortForm: id !== "live", resolveAcuteSafety };
  if (id === "live") {
    const [engine, report] = await Promise.all([
      import("../../../supabase/functions/_shared/quickscan/engine"),
      import("../../../supabase/functions/_shared/quickscan/report240"),
    ]);
    const bank = {
      map: engine.QUESTION_MAP,
      visibleQuestions: engine.visibleQuestions,
      activeAnswers: engine.activeAnswers,
      questionOptions: engine.questionOptions,
      questionText: engine.questionText,
      questionHelp: (q) => q.help,
      label: (id, value, answers) => engine.answerHelpers.label(id, value, answers),
    };
    return {
      ...base, bank, SKIP: engine.SKIP, stepTitle: engine.stepTitle, questionVersion: engine.QUESTION_VERSION,
      prepare(raw) {
        const answers = engine.activeAnswers(raw);
        if (resolveAcuteSafety(answers).blocked) return { ok: false, status: 409 };
        if (!engine.isComplete(answers)) return { ok: false, status: 400 };
        return { ok: true, answers, report: report.composeReport240(answers) };
      },
    };
  }
  const [questions, submit, context, migration] = await Promise.all([
    import("../../../supabase/functions/_shared/quickscan/v237/questions237"),
    import("../../../supabase/functions/_shared/quickscan/v237/submit237"),
    import("../../lib/quickscanContext141"),
    import("../../../supabase/functions/_shared/quickscan/v237/normalize237"),
  ]);
  return {
    ...base, bank: questions.Q237, SKIP: questions.SKIP, stepTitle: questions.stepTitle237, questionVersion: questions.QUESTION_VERSION_237,
    upgrade: migration.upgradeFrom236,
    prepare(raw, extra) {
      const prepared = submit.prepareSubmission237(raw);
      if (!prepared.ok) return { ok: false, status: prepared.status };
      try {
        const answers = context.serialize141(prepared.answers, extra);
        const details = Object.fromEntries(Object.entries(answers).filter(([id]) => id.startsWith("X14_")));
        if (!context.addContext141(prepared.report, details)) return {ok:false,status:400};
        return {ok:true,answers,report:prepared.report};
      } catch { return {ok:false,status:400}; }
    },
  };
}
