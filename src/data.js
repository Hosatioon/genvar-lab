// Rasgos didácticos (NO clínicos). Puedes agregar más.
export const TRAITS = [
  {
    id: "T1",
    name: "Riesgo X (Dominante)",
    description:
      "Riesgo didáctico con herencia dominante: basta 1 alelo de riesgo para contar riesgo.",
    alleleRisk: "a",         // alelo de riesgo
    mode: "dominant",        // dominant | recessive | additive
    baselineRisk: 5          // % de riesgo base (educativo)
  },
  {
    id: "T2",
    name: "Riesgo Y (Recesivo)",
    description:
      "Riesgo didáctico con herencia recesiva: se requieren 2 alelos de riesgo.",
    alleleRisk: "b",
    mode: "recessive",
    baselineRisk: 3
  },
  {
    id: "T3",
    name: "Riesgo Z (Aditivo)",
    description:
      "Riesgo aditivo: 0/1/2 alelos de riesgo => bajo/medio/alto (didáctico).",
    alleleRisk: "c",
    mode: "additive",
    baselineRisk: 2
  }
];

// Personas iniciales (puedes borrarlas y crear las tuyas)
export const INITIAL_PEOPLE = [
  {
    id: "p1",
    name: "Alex",
    genotypes: { T1: "Aa", T2: "BB", T3: "Cc" }
  },
  {
    id: "p2",
    name: "Blair",
    genotypes: { T1: "aa", T2: "Bb", T3: "cc" }
  },
  {
    id: "p3",
    name: "Casey",
    genotypes: { T1: "AA", T2: "bb", T3: "CC" }
  }
];

// Frecuencias (para generar personas aleatorias)
export const ALLELE_FREQ = {
  // p = frecuencia del alelo mayúscula, q = frecuencia del alelo minúscula
  // (p + q = 1). Usado para generar AA, Aa, aa por Hardy–Weinberg.
  T1: { major: "A", minor: "a", p: 0.7, q: 0.3 },
  T2: { major: "B", minor: "b", p: 0.8, q: 0.2 },
  T3: { major: "C", minor: "c", p: 0.75, q: 0.25 }
};
