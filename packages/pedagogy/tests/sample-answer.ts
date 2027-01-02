import { idealLab, isLab } from "../src";
import { idealBoard, isBoardType } from "./board-answers";

/** Bonne réponse d'un plateau de manipulation ou d'une mise en ordre, telle que le navigateur l'enverrait. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const sampleAnswer = (s: any): string => (isLab(s) ? idealLab(s) : isBoardType(s.type) ? idealBoard(s) : s.type === "ORDER" ? s.expected.join(",") : (() => { throw new Error(s.type); })());
