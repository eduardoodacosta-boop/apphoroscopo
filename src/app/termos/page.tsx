import type { Metadata } from "next";
import Link from "next/link";
import { H2, LegalPage, Ul } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Termos de uso | Um Sinal" };

export default function Termos() {
  return (
    <LegalPage title="Termos de uso" updated="10 de dezembro de 2026">
      <p>
        Estes termos valem para o uso do site Um Sinal, oferecido pela empresa inscrita no CNPJ 70.538.690/0001-12
        (&ldquo;Um Sinal&rdquo;, &ldquo;nós&rdquo;). Ao usar o site ou comprar uma leitura, você concorda com eles.
        Contato: contato@umsinal.com.br.
      </p>

      <H2>1. O que é o Um Sinal</H2>
      <p>
        O Um Sinal oferece leituras de mão (quiromancia) feitas a partir de uma foto da palma. As leituras são escritas
        por inteligência artificial, seguindo a tradição da quiromancia, a partir dos traços visíveis na foto e das
        respostas que você dá.
      </p>
      <p>
        <strong>As leituras são entretenimento e autoconhecimento.</strong> A quiromancia não é ciência e não prevê o
        futuro. As leituras não substituem orientação médica, psicológica, jurídica, financeira ou de qualquer outro
        profissional, e não devem ser a base de decisões sobre saúde, dinheiro, trabalho ou relacionamentos.
      </p>

      <H2>2. Quem pode usar</H2>
      <p>
        O site é destinado a pessoas com 18 anos ou mais. Envie apenas a foto da sua própria mão. Não envie foto da mão
        de outra pessoa sem a autorização dela.
      </p>

      <H2>3. Prévia grátis e leitura completa</H2>
      <Ul>
        <li>A prévia é gratuita e não exige cadastro.</li>
        <li>
          A leitura completa custa R$ 9,90 e a combinação de mãos completa custa R$ 14,90 (preços de lançamento) (paga por uma das duas pessoas e liberada para as duas no mesmo link), sempre em pagamento único por Pix. Não há assinatura nem cobrança recorrente.
        </li>
        <li>
          A leitura completa é entregue na tela logo após a confirmação do pagamento, e você pode recebê-la em PDF
          por e-mail. Por privacidade, não guardamos a sua foto; o texto da leitura fica guardado por 30 dias, só
          para gerar o PDF.
        </li>
        <li>
          Se a página fechar durante o pagamento, a leitura pode ser retomada no mesmo aparelho por até 24 horas. Em
          caso de problema, escreva para contato@umsinal.com.br informando o número do pedido.
        </li>
      </Ul>

      <H2>4. Pagamento</H2>
      <p>
        Os pagamentos são processados pelo Mercado Pago. No app do seu banco, o recebedor aparece com o nome oficial da
        empresa responsável pelo Um Sinal (CNPJ 70.538.690/0001-12). Não temos acesso aos dados da sua conta bancária.
      </p>

      <H2>5. Arrependimento e reembolso</H2>
      <p>
        Você pode pedir o reembolso integral em até 7 dias após a compra, sem precisar justificar, escrevendo para
        contato@umsinal.com.br com o número do pedido. Também reembolsamos quando, por falha nossa, a leitura paga não for
        entregue. O valor volta pelo mesmo meio de pagamento.
      </p>

      <H2>6. Uso adequado</H2>
      <p>Não é permitido usar o site para enviar imagens ofensivas ou ilegais, tentar burlar o pagamento ou sobrecarregar o serviço.</p>

      <H2>7. Propriedade intelectual</H2>
      <p>
        A marca, o visual e os textos do site pertencem ao Um Sinal. A leitura entregue é para seu uso pessoal: você pode
        guardá-la e compartilhá-la com quem quiser.
      </p>

      <H2>8. Limitação de responsabilidade</H2>
      <p>
        Por ser conteúdo de entretenimento, não nos responsabilizamos por decisões tomadas com base nas leituras. O
        serviço pode ficar indisponível temporariamente por manutenção ou falhas de fornecedores.
      </p>

      <H2>9. Privacidade</H2>
      <p>
        O tratamento dos seus dados está descrito na <Link href="/privacidade" className="underline">política de privacidade</Link>.
      </p>

      <H2>10. Mudanças e foro</H2>
      <p>
        Podemos atualizar estes termos; a data no topo indica a versão em vigor. Vale a legislação brasileira,
        incluindo o Código de Defesa do Consumidor. Fica eleito o foro do domicílio do consumidor.
      </p>
    </LegalPage>
  );
}
