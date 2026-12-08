import type { Language } from "../schemas";
import { en, type Messages } from "./en";
import { es } from "./es";
import { nb } from "./nb";

export type { Messages };

/** The interface's text in each language; the chosen language also sets the AI's language. */
export const MESSAGES: Record<Language, Messages> = { en, nb, es };
