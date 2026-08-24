export type Divisao = "CGAUX" | "COTDI" | "COPBA" | "DIPBA" | "COMUM";

export interface Item {
  tipo: string;
  numero: string;
}

export interface Posto {
  numero: number;
  nome: string;
  /** ocupante do turno da tarde, quando diferente */
  nomeTarde?: string;
  divisao: Divisao;
  vaga?: boolean;
  itens: Item[];
  /** posição do marcador em % da largura/altura da planta */
  x: number;
  y: number;
}

export type Turno = "manha" | "tarde";

export const turnos: { id: Turno; label: string }[] = [
  { id: "manha", label: "Manhã" },
  { id: "tarde", label: "Tarde" },
];

/** nome exibido no posto conforme o turno */
export const nomeDoPosto = (p: Posto, turno: Turno) =>
  turno === "tarde" && p.nomeTarde ? p.nomeTarde : p.nome;


const W = 1920;
const H = 1080;
const p = (px: number, py: number) => ({ x: (px / W) * 100, y: (py / H) * 100 });

const mesa = (n: string): Item => ({ tipo: "Mesa", numero: n });
const teclado = (n: string): Item => ({ tipo: "Teclado", numero: n });
const gaveta = (n: string): Item => ({ tipo: "Gaveta", numero: n });
const armario = (n: string): Item => ({ tipo: "Armário", numero: n });

export const postos: Posto[] = [
  { numero: 1, nome: "Kevin", nomeTarde: "Ana Maria", divisao: "CGAUX", itens: [mesa("057544"), teclado("068262"), gaveta("049094")], ...p(1055, 857) },
  { numero: 2, nome: "Kauã", nomeTarde: "Alana", divisao: "CGAUX", itens: [mesa("072365"), teclado("067981"), gaveta("049228")], ...p(1052, 714) },
  { numero: 3, nome: "Mesa vaga", divisao: "CGAUX", vaga: true, itens: [], ...p(1015, 645) },
  { numero: 4, nome: "Elisângela Gomes", divisao: "CGAUX", itens: [], ...p(1105, 637) },
  { numero: 5, nome: "Vitória Kaylla", nomeTarde: "Ana Cristina", divisao: "CGAUX", itens: [mesa("056692"), teclado("0667537"), gaveta("030799")], ...p(1193, 645) },
  { numero: 6, nome: "Ana Cláudia", divisao: "CGAUX", itens: [mesa("056694"), teclado("066704"), gaveta("049096")], ...p(1285, 631) },
  { numero: 7, nome: "Rayane", divisao: "COPBA", itens: [mesa("41061200"), teclado("41175047"), gaveta("41061286"), armario("41065088")], ...p(1345, 634) },
  { numero: 8, nome: "Mesa vaga", divisao: "COPBA", vaga: true, itens: [], ...p(1483, 528) },
  { numero: 9, nome: "Mesa de reunião", divisao: "COMUM", itens: [], ...p(1425, 437) },
  { numero: 10, nome: "André Luiz", divisao: "COTDI", itens: [mesa("056890"), teclado("067408"), gaveta("059420")], ...p(1390, 292) },
  { numero: 11, nome: "Samuel", divisao: "COMUM", itens: [teclado("067431")], ...p(1487, 236) },
  { numero: 12, nome: "Elisângela Ferreira", divisao: "DIPBA", itens: [mesa("056884"), teclado("39446570"), gaveta("049356")], ...p(1180, 449) },
  { numero: 13, nome: "Catarina", divisao: "DIPBA", itens: [mesa("056885"), teclado("066713"), gaveta("049062")], ...p(1177, 311) },
  { numero: 14, nome: "Isabela", divisao: "DIPBA", itens: [mesa("056887"), teclado("066647"), gaveta("030761")], ...p(1022, 311) },
  { numero: 15, nome: "Edilene", divisao: "DIPBA", itens: [mesa("056886"), teclado("067541"), gaveta("049055")], ...p(1000, 447) },
  { numero: 16, nome: "Joselma", divisao: "CGAUX", itens: [mesa("072838"), teclado("066705"), gaveta("059422")], ...p(1000, 504) },
  { numero: 17, nome: "Wesley", divisao: "CGAUX", itens: [], ...p(940, 543) },
  { numero: 18, nome: "Robson", divisao: "COPBA", itens: [mesa("056889"), teclado("41175044"), gaveta("049060")], ...p(944, 443) },
  { numero: 19, nome: "André Massena", divisao: "CGAUX", itens: [mesa("056010"), teclado("40382636"), gaveta("049056")], ...p(940, 314) },
  { numero: 20, nome: "Flávio", divisao: "CGAUX", itens: [], ...p(970, 268) },
  { numero: 21, nome: "Suely", divisao: "DIPBA", itens: [mesa("056368"), teclado("41175045"), gaveta("04963"), armario("04549")], ...p(805, 212) },
  { numero: 22, nome: "Sala Constança", divisao: "COTDI", itens: [mesa("056126"), teclado("40382696"), armario("049548")], ...p(622, 376) },
  { numero: 23, nome: "Mesa vaga", divisao: "COTDI", vaga: true, itens: [], ...p(760, 212) },
  { numero: 24, nome: "Raissa", divisao: "COTDI", itens: [mesa("056894"), teclado("068230"), gaveta("049059")], ...p(778, 431) },
  { numero: 25, nome: "Petra", divisao: "COTDI", itens: [mesa("056891"), teclado("41175046"), gaveta("049061")], ...p(783, 558) },
  { numero: 26, nome: "Victória", divisao: "COTDI", itens: [mesa("056892"), teclado("071208"), gaveta("049061")], ...p(608, 558) },
  { numero: 27, nome: "Maria Clara", divisao: "COTDI", itens: [mesa("056893"), teclado("067710"), gaveta("049064")], ...p(610, 433) },
];

/** Itens patrimoniais que não pertencem a um posto específico */
export const itensComuns: { divisao: Divisao; descricao: string; numero: string }[] = [
  { divisao: "CGAUX", descricao: "Armário mini", numero: "058440" },
  { divisao: "CGAUX", descricao: "Armário grande", numero: "049546" },
  { divisao: "CGAUX", descricao: "Mesa Elisângela (CGAUX)", numero: "072366" },
  { divisao: "CGAUX", descricao: "Teclado Elisângela (CGAUX)", numero: "071331" },
  { divisao: "CGAUX", descricao: "Gaveta Elisângela (CGAUX)", numero: "057960" },
  { divisao: "COTDI", descricao: "Armário COTDI", numero: "049545" },
];

export const divisoes: { id: Divisao; label: string }[] = [
  { id: "CGAUX", label: "CGAUX" },
  { id: "COTDI", label: "COTDI" },
  { id: "COPBA", label: "COPBA" },
  { id: "DIPBA", label: "DIPBA" },
  { id: "COMUM", label: "Área comum" },
];
