import type { Language } from "../schemas";

/**
 * The fixed answers of the mock mode (AI_MODE=mock): the population variance,
 * σ² = 1/N Σ (x_i − μ)², with μ as the circled symbol. Written like Gemini's output.
 */

export const MOCK_FORMULA = "\\sigma^2 = \\frac{1}{N} \\sum_{i=1}^{N} (x_i - \\mu)^2";

interface MockText {
  context: string;
  mu: { name: string; howToRead: string; meaning: string; pitfall: string };
  answers: { meaning: string; reading: string; why: string; note: string };
  summary: string;
  symbols: { latex: string; name: string; howToRead: string; meaning: string }[];
  noFormula: string;
  unclearMark: string;
}

export const MOCK_TEXT: Record<Language, MockText> = {
  en: {
    context: "Statistics — population variance",
    mu: {
      name: "mu, the population mean",
      howToRead: "“mu”",
      meaning: "The mean of the whole population: the average of all $N$ values $x_i$.",
      pitfall: "Don't confuse it with the sample mean $\\bar{x}$, which is computed from a sample.",
    },
    answers: {
      meaning: "It is the centre every value is compared with: $x_i - \\mu$ is how far $x_i$ lies from the mean.",
      reading: "Say “mu”. The whole formula reads “sigma squared equals one over N times the sum of x i minus mu, squared”.",
      why: "The variance measures how spread out the values are around their centre, so the formula needs that centre: $\\mu$.",
      note: "This is the mock mode: every note gets this same answer. With Gemini, your question is answered here.",
    },
    summary: "The population variance: the average of the squared distances between each value and the population mean $\\mu$.",
    symbols: [
      { latex: "\\sigma^2", name: "sigma squared", howToRead: "“sigma squared”", meaning: "The population variance, the result of the formula." },
      { latex: "N", name: "N", howToRead: "“N”", meaning: "The number of values in the population." },
      { latex: "\\sum_{i=1}^{N}", name: "summation", howToRead: "“the sum from i equals 1 to N”", meaning: "Add up the expression for every value, from the first to the last." },
      { latex: "x_i", name: "x sub i", howToRead: "“x i”", meaning: "The $i$-th value of the population." },
      { latex: "\\mu", name: "mu", howToRead: "“mu”", meaning: "The population mean." },
    ],
    noFormula: "I couldn't find a mathematical formula in this photo.",
    unclearMark: "I can't tell which symbol you circled: the mark covers several symbols.",
  },
  nb: {
    context: "Statistikk — populasjonsvarians",
    mu: {
      name: "my, populasjonsgjennomsnittet",
      howToRead: "«my»",
      meaning: "Gjennomsnittet for hele populasjonen: snittet av alle de $N$ verdiene $x_i$.",
      pitfall: "Ikke bland det med utvalgsgjennomsnittet $\\bar{x}$, som regnes ut fra et utvalg.",
    },
    answers: {
      meaning: "Det er sentrum som hver verdi sammenlignes med: $x_i - \\mu$ er hvor langt $x_i$ ligger fra gjennomsnittet.",
      reading: "Si «my». Hele formelen leses «sigma i andre er lik én over N ganger summen av x i minus my, i andre».",
      why: "Variansen måler hvor spredt verdiene er rundt sentrum, så formelen trenger dette sentrumet: $\\mu$.",
      note: "Dette er testmodus: alle notater får dette samme svaret. Med Gemini blir spørsmålet ditt besvart her.",
    },
    summary: "Populasjonsvariansen: gjennomsnittet av de kvadrerte avstandene mellom hver verdi og populasjonsgjennomsnittet $\\mu$.",
    symbols: [
      { latex: "\\sigma^2", name: "sigma i andre", howToRead: "«sigma i andre»", meaning: "Populasjonsvariansen, resultatet av formelen." },
      { latex: "N", name: "N", howToRead: "«N»", meaning: "Antall verdier i populasjonen." },
      { latex: "\\sum_{i=1}^{N}", name: "summetegn", howToRead: "«summen fra i lik 1 til N»", meaning: "Legg sammen uttrykket for hver verdi, fra den første til den siste." },
      { latex: "x_i", name: "x indeks i", howToRead: "«x i»", meaning: "Verdi nummer $i$ i populasjonen." },
      { latex: "\\mu", name: "my", howToRead: "«my»", meaning: "Populasjonsgjennomsnittet." },
    ],
    noFormula: "Jeg fant ingen matematisk formel i dette bildet.",
    unclearMark: "Jeg ser ikke hvilket symbol du ringet inn: markeringen dekker flere symboler.",
  },
  es: {
    context: "Estadística — varianza poblacional",
    mu: {
      name: "mu, la media poblacional",
      howToRead: "«mu»",
      meaning: "La media de toda la población: el promedio de los $N$ valores $x_i$.",
      pitfall: "No la confundas con la media muestral $\\bar{x}$, que se calcula a partir de una muestra.",
    },
    answers: {
      meaning: "Es el centro con el que se compara cada valor: $x_i - \\mu$ es lo lejos que está $x_i$ de la media.",
      reading: "Se lee «mu». La fórmula entera se lee «sigma al cuadrado es igual a uno entre N por el sumatorio de x sub i menos mu, al cuadrado».",
      why: "La varianza mide cuánto se dispersan los valores alrededor de su centro, así que la fórmula necesita ese centro: $\\mu$.",
      note: "Este es el modo de prueba: todas las notas reciben esta misma respuesta. Con Gemini, aquí se responde a tu pregunta.",
    },
    summary: "La varianza poblacional: el promedio de las distancias al cuadrado entre cada valor y la media poblacional $\\mu$.",
    symbols: [
      { latex: "\\sigma^2", name: "sigma al cuadrado", howToRead: "«sigma al cuadrado»", meaning: "La varianza poblacional, el resultado de la fórmula." },
      { latex: "N", name: "N", howToRead: "«ene»", meaning: "El número de valores de la población." },
      { latex: "\\sum_{i=1}^{N}", name: "sumatorio", howToRead: "«sumatorio desde i igual a 1 hasta N»", meaning: "Suma la expresión para cada valor, del primero al último." },
      { latex: "x_i", name: "x sub i", howToRead: "«x sub i»", meaning: "El valor número $i$ de la población." },
      { latex: "\\mu", name: "mu", howToRead: "«mu»", meaning: "La media poblacional." },
    ],
    noFormula: "No he encontrado ninguna fórmula matemática en esta foto.",
    unclearMark: "No sé qué símbolo has rodeado: la marca cubre varios símbolos.",
  },
};
