export type Family = "nonmetal" | "alkali" | "halogen" | "noble" | "metal" | "organic";
export type GameMode = "standard" | "redox_challenge" | "endless";
export type Bond = "ionic" | "covalent";

export interface ElementInfo { name: string; number: number; mass: number; family: Family; energy: number; fact: string }

/** Standard atomic masses, in g/mol. */
export const ELEMENTS: Record<string, ElementInfo> = {
  H: { name: "Hydrogen", number: 1, mass: 1.008, family: "nonmetal", energy: 3, fact: "The lightest element" },
  He: { name: "Helium", number: 2, mass: 4.0026, family: "noble", energy: 6, fact: "Second lightest element" },
  Li: { name: "Lithium", number: 3, mass: 6.94, family: "alkali", energy: 3, fact: "The lightest metal, used in batteries" },
  C: { name: "Carbon", number: 6, mass: 12.011, family: "nonmetal", energy: 4, fact: "The basis of organic chemistry" },
  N: { name: "Nitrogen", number: 7, mass: 14.007, family: "nonmetal", energy: 4, fact: "Most of the air you breathe" },
  O: { name: "Oxygen", number: 8, mass: 15.999, family: "nonmetal", energy: 4, fact: "Reacts with almost everything" },
  F: { name: "Fluorine", number: 9, mass: 18.998, family: "halogen", energy: 4, fact: "The most electronegative element" },
  Ne: { name: "Neon", number: 10, mass: 20.18, family: "noble", energy: 7, fact: "Glows red-orange in signs" },
  Na: { name: "Sodium", number: 11, mass: 22.99, family: "alkali", energy: 3, fact: "A soft metal that reacts with water" },
  P: { name: "Phosphorus", number: 15, mass: 30.974, family: "nonmetal", energy: 4, fact: "Part of DNA's backbone" },
  S: { name: "Sulfur", number: 16, mass: 32.06, family: "nonmetal", energy: 4, fact: "A yellow solid" },
  Cl: { name: "Chlorine", number: 17, mass: 35.45, family: "halogen", energy: 3, fact: "A reactive green gas" },
  Ar: { name: "Argon", number: 18, mass: 39.95, family: "noble", energy: 7, fact: "The most common noble gas in air" },
  K: { name: "Potassium", number: 19, mass: 39.098, family: "alkali", energy: 4, fact: "Your nerves need it" },
  Fe: { name: "Iron", number: 26, mass: 55.845, family: "metal", energy: 5, fact: "Carries oxygen in your blood" },
  Cu: { name: "Copper", number: 29, mass: 63.546, family: "metal", energy: 5, fact: "Conducts heat and electricity well" },
  Zn: { name: "Zinc", number: 30, mass: 65.38, family: "metal", energy: 4, fact: "Protects steel from rust" },
  Br: { name: "Bromine", number: 35, mass: 79.904, family: "halogen", energy: 4, fact: "A liquid at room temperature" },
  Rb: { name: "Rubidium", number: 37, mass: 85.468, family: "alkali", energy: 5, fact: "Used in atomic clocks" },
  I: { name: "Iodine", number: 53, mass: 126.904, family: "halogen", energy: 5, fact: "Your thyroid needs it" },
};

export interface Recipe {
  name: string;
  formula: string;
  atoms: Record<string, number>;
  bond: Bond;
  energy: number;
  mult: number;
  fact: string;
}

const sub = (n: number) => (n === 1 ? "" : String.fromCharCode(0x2080 + n));

/** Points grow with the number of atoms, so bigger molecules are worth the harder draw. */
const BY_SIZE: Record<number, [energy: number, mult: number]> = { 2: [7, 2], 3: [10, 2.7], 4: [13, 3.5], 5: [16, 4.4] };

function recipe(name: string, atoms: Record<string, number>, bond: Bond, fact: string, extra = 0): Recipe {
  const size = Object.values(atoms).reduce((a, b) => a + b, 0);
  const [energy, mult] = BY_SIZE[size];
  return { name, atoms, bond, fact, energy: energy + extra, mult, formula: Object.entries(atoms).map(([s, n]) => s + sub(n)).join("") };
}

export const RECIPES: Recipe[] = [
  recipe("Water", { H: 2, O: 1 }, "covalent", "Bent shape, about 104.5° between the hydrogens", 2),
  recipe("Table salt", { Na: 1, Cl: 1 }, "ionic", "Sodium gives chlorine an electron", 1),
  recipe("Carbon dioxide", { C: 1, O: 2 }, "covalent", "A straight, symmetrical molecule"),
  recipe("Carbon monoxide", { C: 1, O: 1 }, "covalent", "Toxic, with a triple bond"),
  recipe("Ammonia", { N: 1, H: 3 }, "covalent", "The starting point for most fertilizer"),
  recipe("Methane", { C: 1, H: 4 }, "covalent", "The main part of natural gas"),
  recipe("Hydrogen chloride", { H: 1, Cl: 1 }, "covalent", "Becomes hydrochloric acid in water"),
  recipe("Hydrogen peroxide", { H: 2, O: 2 }, "covalent", "Breaks down into water and oxygen"),
  recipe("Sodium hydroxide", { Na: 1, O: 1, H: 1 }, "ionic", "Lye, a strong base"),
  recipe("Sodium oxide", { Na: 2, O: 1 }, "ionic", "Used in making glass"),
  recipe("Nitric oxide", { N: 1, O: 1 }, "covalent", "A signal molecule in your blood vessels"),
  recipe("Nitrogen dioxide", { N: 1, O: 2 }, "covalent", "The brown in city smog"),
  recipe("Nitrous oxide", { N: 2, O: 1 }, "covalent", "Laughing gas"),
  recipe("Formaldehyde", { C: 1, H: 2, O: 1 }, "covalent", "The simplest aldehyde"),
  recipe("Hydrogen cyanide", { H: 1, C: 1, N: 1 }, "covalent", "Made naturally in some fruit pits"),
  recipe("Chloroform", { C: 1, H: 1, Cl: 3 }, "covalent", "An early anesthetic"),
  recipe("Phosgene", { C: 1, O: 1, Cl: 2 }, "covalent", "Used to make polycarbonate"),
  recipe("Hydrogen sulfide", { H: 2, S: 1 }, "covalent", "Smells like rotten eggs"),
  recipe("Sulfur dioxide", { S: 1, O: 2 }, "covalent", "Released by volcanoes"),
  recipe("Sulfur trioxide", { S: 1, O: 3 }, "covalent", "Makes sulfuric acid with water"),
  recipe("Carbon disulfide", { C: 1, S: 2 }, "covalent", "Dissolves cellulose to make rayon"),
  recipe("Phosphine", { P: 1, H: 3 }, "covalent", "Ammonia's heavier cousin"),
  recipe("Phosphorus trichloride", { P: 1, Cl: 3 }, "covalent", "A building block for flame retardants"),
  recipe("Hydrogen fluoride", { H: 1, F: 1 }, "covalent", "Etches glass"),
  recipe("Carbon tetrafluoride", { C: 1, F: 4 }, "covalent", "Used to etch microchips"),
  recipe("Hydrogen bromide", { H: 1, Br: 1 }, "covalent", "A stronger acid than HCl in water"),
  recipe("Lithium fluoride", { Li: 1, F: 1 }, "ionic", "Clear far into the ultraviolet"),
  recipe("Lithium chloride", { Li: 1, Cl: 1 }, "ionic", "Pulls water out of the air"),
  recipe("Lithium oxide", { Li: 2, O: 1 }, "ionic", "Used in ceramic glass"),
  recipe("Lithium hydroxide", { Li: 1, O: 1, H: 1 }, "ionic", "Scrubs CO₂ on spacecraft"),
  recipe("Sodium fluoride", { Na: 1, F: 1 }, "ionic", "Found in some toothpaste"),
  recipe("Sodium bromide", { Na: 1, Br: 1 }, "ionic", "Once a common sedative"),
  recipe("Potassium chloride", { K: 1, Cl: 1 }, "ionic", "A salt substitute", 1),
  recipe("Potassium fluoride", { K: 1, F: 1 }, "ionic", "A source of fluoride ions"),
  recipe("Potassium bromide", { K: 1, Br: 1 }, "ionic", "Used as windows in infrared instruments"),
  recipe("Potassium hydroxide", { K: 1, O: 1, H: 1 }, "ionic", "Makes liquid soap"),
  recipe("Iodine monochloride", { I: 1, Cl: 1 }, "covalent", "Two halogens sharing a bond"),
  recipe("Potassium iodide", { K: 1, I: 1 }, "ionic", "Protects the thyroid from radioactive iodine", 1),
  recipe("Sodium iodide", { Na: 1, I: 1 }, "ionic", "Lights up when hit by gamma rays", 1),
  recipe("Rubidium chloride", { Rb: 1, Cl: 1 }, "ionic", "Used in cell biology", 2),
  recipe("Copper(II) oxide", { Cu: 1, O: 1 }, "ionic", "The black coat on heated copper", 2),
  recipe("Copper(I) oxide", { Cu: 2, O: 1 }, "ionic", "A red oxide, once used in rectifiers", 2),
  recipe("Copper(II) chloride", { Cu: 1, Cl: 2 }, "ionic", "Burns with a blue-green flame", 2),
  recipe("Copper(II) sulfide", { Cu: 1, S: 1 }, "ionic", "Found as the mineral covellite", 2),
  recipe("Zinc oxide", { Zn: 1, O: 1 }, "ionic", "The white in some sunscreens", 2),
  recipe("Zinc sulfide", { Zn: 1, S: 1 }, "ionic", "Glows in the dark when doped", 2),
  recipe("Zinc chloride", { Zn: 1, Cl: 2 }, "ionic", "A soldering flux", 2),
  recipe("Iron(II) oxide", { Fe: 1, O: 1 }, "ionic", "Known as wüstite", 2),
  recipe("Iron(II) sulfide", { Fe: 1, S: 1 }, "ionic", "A classic classroom reaction", 2),
  recipe("Iron(II) chloride", { Fe: 1, Cl: 2 }, "ionic", "Used to clean up wastewater", 2),
  recipe("Iron(III) chloride", { Fe: 1, Cl: 3 }, "ionic", "Etches circuit boards", 2),
  recipe("Iron(III) oxide", { Fe: 2, O: 3 }, "ionic", "The main part of rust", 3),
];

/** Oxides without hydrogen: what Redox Challenge pays double for. */
export const isOxide = (r: Recipe) => "O" in r.atoms && !("H" in r.atoms);

export interface CompoundInfo { name: string; formula: string; family: "organic"; kind: string; atoms: Record<string, number>; energy: number; fact: string; image: string }

export const COMPOUNDS: Record<string, CompoundInfo> = {
  methane: { name: "Methane", formula: "CH₄", family: "organic", kind: "alkane", atoms: { C: 1, H: 4 }, energy: 9, fact: "The simplest alkane", image: "methane" },
  ethane: { name: "Ethane", formula: "C₂H₆", family: "organic", kind: "alkane", atoms: { C: 2, H: 6 }, energy: 12, fact: "Turned into ethylene for plastics", image: "ethane" },
  propene: { name: "Propene", formula: "C₃H₆", family: "organic", kind: "alkene", atoms: { C: 3, H: 6 }, energy: 14, fact: "The monomer of polypropylene", image: "propene" },
  butanol: { name: "1-Butanol", formula: "C₄H₁₀O", family: "organic", kind: "alcohol", atoms: { C: 4, H: 10, O: 1 }, energy: 17, fact: "A solvent and possible fuel", image: "butanol" },
  glucose: { name: "Glucose", formula: "C₆H₁₂O₆", family: "organic", kind: "sugar", atoms: { C: 6, H: 12, O: 6 }, energy: 24, fact: "The sugar your cells run on", image: "glucose" },
};

export interface Helper { id: string; kind: "scientist" | "equipment"; name: string; text: string; image: string }

export const HELPERS: Helper[] = [
  { id: "marie_curiosity", kind: "scientist", name: "Marie Curiosity", text: "+15 J if a product contains oxygen", image: "marie-curiosity" },
  { id: "marie_radiant", kind: "scientist", name: "Marie Radiant", text: "×1.3 for each transition metal that reacts", image: "marie-radiant" },
  { id: "isaac_neurose", kind: "scientist", name: "Isaac Neurose", text: "+3 J for each reacting atom up to neon (atomic number 10)", image: "isaac-neurose" },
  { id: "dmitri_bunsen", kind: "scientist", name: "Dmitri Bunsen", text: "×1.4 if you make two or more molecules at once", image: "dmitri-bunsen" },
  { id: "sem", kind: "equipment", name: "SEM", text: "+4 J for each different family that reacts", image: "sem" },
  { id: "eds", kind: "equipment", name: "EDS", text: "×1.3 if three or more different elements react", image: "eds" },
  { id: "centrifuge", kind: "equipment", name: "Centrifuge Core", text: "+10 J for each ionic product", image: "centrifuge" },
  { id: "fume_hood", kind: "equipment", name: "Fume Hood", text: "×1.25 if a halogen reacts", image: "fume-hood" },
  { id: "mass_spec", kind: "equipment", name: "Mass Spectrometer", text: "+1 J for every 5 g/mol of product", image: "mass-spec" },
  { id: "bunsen", kind: "equipment", name: "Bunsen Burner", text: "×1.15 on every reaction", image: "bunsen" },
  { id: "erlenmeyer", kind: "equipment", name: "Erlenmeyer Flask", text: "+6 J for each molecule made", image: "erlenmeyer" },
  { id: "thermo_stirrer", kind: "equipment", name: "Thermo Stirrer", text: "×1.3 when no atoms are left over", image: "thermo-stirrer" },
];

export const FAMILY_COLOR: Record<Family, string> = {
  nonmetal: "#3b82f6", alkali: "#f59e0b", halogen: "#10b981", noble: "#a855f7", metal: "#94a3b8", organic: "#22c55e",
};
export const FAMILY_NAME: Record<Family, string> = {
  nonmetal: "Nonmetals", alkali: "Alkali metals", halogen: "Halogens", noble: "Noble gases", metal: "Transition metals", organic: "Organic",
};
