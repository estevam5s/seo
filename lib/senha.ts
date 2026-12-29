/** Avaliação de senha feita no próprio navegador. */
const COMUNS = ["123456", "senha", "password", "qwerty", "abc123", "admin", "brasil", "mudar", "102030", "iloveyou", "flamengo", "corinthians", "deus", "jesus", "familia", "letmein", "welcome", "bemvindo", "teste", "master"];
const SEQ = ["abcdefghijklmnopqrstuvwxyz", "0123456789", "qwertyuiop", "asdfghjkl", "zxcvbnm"];
export function avalia(s: string) {
  const dicas: string[] = []; if (!s) return { bits: 0, nivel: 0, nome: "Vazia", tempo: "", dicas };
  let a = 0; if (/[a-z]/.test(s)) a += 26; if (/[A-Z]/.test(s)) a += 26; if (/\d/.test(s)) a += 10; if (/[^A-Za-z0-9]/.test(s)) a += 33;
  const n = s.toLowerCase().replace(/[@4]/g, "a").replace(/[3]/g, "e").replace(/[1!]/g, "i").replace(/[0]/g, "o").replace(/[5$]/g, "s");
  let uteis = s.length;
  for (const c of COMUNS) if (n.includes(c) || s.toLowerCase().includes(c)) { uteis -= c.length - 1; dicas.push(`Contém "${c}", que está entre as primeiras tentativas de qualquer ataque.`); break; }
  for (const q of SEQ) for (const w of [q, [...q].reverse().join("")]) for (let i = 0; i + 4 <= w.length; i++) if (s.toLowerCase().includes(w.slice(i, i + 4))) { uteis -= 3; dicas.push("Tem uma sequência do teclado ou do alfabeto."); i = 99; }
  if (/(.)\1{2,}/.test(s)) { uteis -= 2; dicas.push("Repete o mesmo caractere várias vezes."); }
  if (/(19|20)\d{2}/.test(s)) { uteis -= 2; dicas.push("Parece ter um ano. Datas são fáceis de adivinhar."); }
  if (s.length < 12) dicas.push("Use pelo menos 12 caracteres. Tamanho vale mais do que símbolos.");
  const bits = Math.max(1, Math.round(Math.max(1, uteis) * Math.log2(a || 1)));
  const seg = Math.pow(2, bits - 1) / 1e10; // dez bilhões de tentativas por segundo, para um resumo rápido vazado
  const tempo = seg < 1 ? "menos de um segundo" : seg < 60 ? "segundos" : seg < 3600 ? "minutos" : seg < 86400 ? "horas" : seg < 2.6e6 ? "dias" : seg < 3.15e7 ? "meses" : seg < 3.15e9 ? "anos" : "séculos";
  const nivel = bits < 35 ? 1 : bits < 55 ? 2 : bits < 75 ? 3 : 4;
  return { bits, nivel, nome: ["", "Fraca", "Razoável", "Boa", "Forte"][nivel], tempo, dicas: [...new Set(dicas)] };
}
