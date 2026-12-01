import { downloadText } from "./exporters";
/** Save text as a file in the browser (argument order: name, content, mime). */
export const download = (name: string, content: string, mime: string) => downloadText(name, mime, content);
