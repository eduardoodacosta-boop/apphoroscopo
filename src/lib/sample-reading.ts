// Exemplo de leitura completa, mostrado antes do Pix para a pessoa ver o que vai receber.
// Mão de demonstração (a mesma foto do anúncio), nome fictício. Não é depoimento nem leitura de cliente.
import type { FullReading } from "./full-reading";

export const SAMPLE_NAME = "Ana";

export const SAMPLE_READING: FullReading = {
  title: "Uma mão que pensa com o coração aberto",
  essence: ["Sensibilidade", "Firmeza", "Recomeço"],
  intro:
    "Ana, a sua mão tem linhas longas e bem marcadas, e dedos que se abrem com facilidade. É a mão de quem sente muito, mas não se perde no que sente. Vamos abrir, um por um, os sinais que ficaram bloqueados na prévia.",
  signs: [
    {
      title: "O que a curva da sua linha do coração revela",
      text: "Ela termina entre o indicador e o médio. Isso mostra equilíbrio: você se entrega de verdade, mas só depois de sentir que pode confiar.",
    },
    {
      title: "Onde a sua linha da cabeça encontra a da vida",
      text: "As duas nascem juntas e se separam cedo. Você pensa antes de agir, mas aprendeu a decidir sozinha quando precisa.",
    },
    {
      title: "O monte que mais se destaca na sua palma",
      text: "O monte de Vênus, na base do polegar, é cheio e firme. Fala de calor humano e de uma energia que volta rápido depois do cansaço.",
    },
    {
      title: "O que o seu dedo anelar mostra",
      text: "Ele é um pouco mais longo que o indicador. Na tradição, é sinal de coragem para arriscar e de gosto por se expressar.",
    },
    {
      title: "A linha do destino e o seu momento",
      text: "Ela sobe firme até o meio da palma e fica mais clara depois. É o retrato de quem está mais dona das próprias escolhas agora do que antes.",
    },
    {
      title: "Um traço raro na sua mão",
      text: "Uma pequena linha paralela à da vida, do lado do polegar. A tradição chama de linha de Marte: uma força de reserva para os dias difíceis.",
    },
    {
      title: "O que a sua mão pede para os próximos meses",
      text: "Menos explicação, mais movimento. A sua mão mostra alguém que já sabe o caminho e só precisa se dar permissão.",
    },
  ],
  sections: [
    {
      heading: "Linha do coração",
      seen: "Longa, curva suave, terminando entre o indicador e o médio.",
      highlight: "Você ama com os dois pés no chão e o coração inteiro.",
      reading: [
        "Você não se apaixona por qualquer coisa. Mas, quando escolhe, escolhe de verdade.",
        "Talvez pouca gente saiba como você sente fundo. Você mostra aos poucos, para quem merece.",
      ],
      gift: "Lealdade que acolhe",
    },
    {
      heading: "Linha da cabeça",
      seen: "Comprida, quase reta, descendo de leve no final.",
      highlight: "A sua cabeça é prática, mas deixa uma janela aberta para a intuição.",
      reading: [
        "Você organiza o mundo com lógica, e mesmo assim ouve aquele pressentimento.",
        "Quando você confia nos dois juntos, as suas decisões saem mais leves.",
      ],
      gift: "Clareza com sensibilidade",
    },
    {
      heading: "Linha da vida",
      seen: "Ampla, contornando bem o monte de Vênus.",
      highlight: "Você recarrega perto de quem ama e de lugares que fazem sentido.",
      reading: [
        "Ela não fala de quanto tempo, e sim de como você vive: com intensidade e calor.",
        "O seu corpo pede pausas de verdade. Quando você respeita isso, volta ainda mais forte.",
      ],
      gift: "Vitalidade que contagia",
    },
    {
      heading: "Linha do destino",
      seen: "Firme a partir do meio da palma, subindo em direção ao dedo médio.",
      highlight: "O seu caminho ficou mais seu, e isso aparece na sua mão.",
      reading: [
        "No começo, outras pessoas tiveram muita influência nas suas escolhas.",
        "Agora a linha fica mais nítida: é você quem está assinando os próximos capítulos.",
      ],
      gift: "Autonomia conquistada",
    },
  ],
  topicTitle: "O que a sua mão diz sobre o amor",
  topicHighlight: "Você não precisa de pressa. Precisa de verdade.",
  topic: [
    "A sua linha do coração mostra alguém que se doa, mas que já aprendeu a não se perder no outro.",
    "Quando você se permite mostrar o que sente sem medo de parecer demais, os vínculos ficam mais leves.",
  ],
  advice: "Confie mais no que você já sabe sobre você. A sua mão mostra alguém pronto para escolher com o coração e com a cabeça ao mesmo tempo.",
  ritual: "Esta semana, escreva num papel uma coisa que você quer viver em 2027 e guarde dentro da carteira.",
};
