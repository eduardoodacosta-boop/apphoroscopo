import type { Metadata } from "next";
import { H2, LegalPage, Ul } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Política de privacidade | Um Sinal" };

export default function Privacidade() {
  return (
    <LegalPage title="Política de privacidade" updated="10 de dezembro de 2026">
      <p>
        Esta política explica como o Um Sinal trata seus dados pessoais, de acordo com a Lei Geral de Proteção de Dados
        (LGPD, Lei 13.709/2018). O controlador dos dados é a empresa inscrita no CNPJ 70.538.690/0001-12. Para qualquer
        assunto sobre seus dados, escreva para contato@umsinal.com.br.
      </p>

      <H2>Resumo</H2>
      <Ul>
        <li>Usamos a foto da sua mão só para gerar a sua leitura. Não a guardamos.</li>
        <li>Não vendemos nem alugamos seus dados.</li>
        <li>Não usamos cookies de rastreamento ou publicidade.</li>
      </Ul>

      <H2>Quais dados usamos e para quê</H2>
      <Ul>
        <li>
          <strong>Foto da palma da mão:</strong> para gerar a prévia e a leitura completa. Tratada com o seu
          consentimento, dado na tela da foto. A foto passa pelos nossos servidores apenas durante o processamento e não
          é gravada em banco de dados, disco ou registros.
        </li>
        <li>
          <strong>Primeiro nome, mão dominante, tema, signo, situação amorosa, momento de vida e a pergunta que você fizer:</strong> para personalizar a leitura. A data de nascimento serve só para calcular o signo no seu aparelho e não é enviada para nós.
        </li>
        <li>
          <strong>E-mail:</strong> informado no pagamento, é enviado ao Mercado Pago para o comprovante e a identificação
          do pagamento. Também usamos esse e-mail para mandar a confirmação do pagamento e uma cópia da sua leitura
          completa. Só mandamos dicas e novidades se você marcar a caixa específica para isso.
        </li>
        <li>
          <strong>Dados do pagamento:</strong> número e situação do pedido, para liberar a leitura e atender pedidos de
          reembolso. Os dados bancários ficam com o Mercado Pago e o seu banco; não temos acesso a eles.
        </li>
        <li>
          <strong>Dicas e novidades (só se você marcar):</strong> o e-mail, o primeiro nome e o signo, para mandar dicas
          e conteúdos sobre horóscopo e tarô e avisar sobre novos produtos, como tarô e horóscopo completo. Guardamos também o
          texto que você aceitou e quando. Você pode cancelar a qualquer momento pelo link no próprio e-mail ou
          escrevendo para contato@umsinal.com.br.
        </li>
        <li>
          <strong>Combinação de mãos (só se você usar):</strong> com a sua autorização, guardamos por 30 dias o primeiro
          nome, a relação escolhida (amor, trabalho, amizade ou família), uma descrição em texto da sua mão (nunca a
          foto), a prévia e o texto da combinação e, se você informar, o seu e-mail para receber o resultado. Quem tem o
          link da combinação consegue vê-la. Depois de 30 dias, tudo é apagado automaticamente.
        </li>
        <li>
          <strong>Prévia grátis:</strong> guardamos por 7 dias o texto da prévia e o primeiro nome (nunca a foto), para
          você poder recebê-la por e-mail. Se você pedir, usamos o e-mail só para mandar a prévia, uma vez; ele não entra
          na lista de novidades, a não ser que você marque a caixa específica. Depois de 7 dias, o texto é apagado
          automaticamente.
        </li>
        <li>
          <strong>Pagamento:</strong> quando um Pix é confirmado, guardamos o e-mail informado no pagamento e o número do
          pedido, só para entrega, atendimento e a garantia de 7 dias.
        </li>
        <li>
          <strong>Leitura completa:</strong> guardamos por 30 dias o texto da sua leitura paga (nunca a foto), para
          montar o PDF e reenviar por e-mail quando você pedir. Se você pedir o PDF por e-mail, guardamos esse e-mail e o
          primeiro nome como cliente, só para entregas e atendimento; ele só entra na lista de novidades se você marcar a
          caixa específica. Para montar a capa do PDF, a foto da sua mão passa pelo servidor só na memória, e não é
          guardada.
        </li>
        <li>
          <strong>Medidas da mão:</strong> o seu próprio celular mede a proporção dos dedos na foto. Só esses números são
          enviados junto com a leitura.
        </li>
        <li>
          <strong>Contagem de visitas:</strong> contamos, sem cookies e sem nenhum dado pessoal, quantas pessoas passam
          por cada etapa do site (por exemplo: abriu a página, fez a prévia, pagou) e de onde vieram (por exemplo:
          Instagram), para melhorar o site.
        </li>
        <li>
          <strong>Dados técnicos:</strong> como endereço IP e tipo de navegador, registrados automaticamente pela
          hospedagem para segurança e funcionamento do site.
        </li>
      </Ul>

      <H2>Com quem compartilhamos</H2>
      <p>Apenas com fornecedores necessários para o serviço funcionar:</p>
      <Ul>
        <li>
          <strong>Anthropic</strong> (Estados Unidos), provedora da inteligência artificial que escreve as leituras:
          recebe a foto e as respostas para gerar o texto.
        </li>
        <li>
          <strong>Mercado Pago</strong> (Brasil): processa os pagamentos.
        </li>
        <li>
          <strong>Vercel</strong> (Estados Unidos): hospeda o site.
        </li>
        <li>
          <strong>Resend</strong> (Estados Unidos): envia os e-mails de confirmação, a cópia da leitura e o PDF.
        </li>
        <li>
          <strong>Upstash</strong> (servidores em São Paulo): guarda por 7 dias o texto das prévias, por 30 dias os dados
          da combinação de mãos e o texto das leituras completas, e guarda a lista de e-mails e os e-mails de quem pagou.
        </li>
      </Ul>
      <p>
        Como alguns desses fornecedores ficam nos Estados Unidos, há transferência internacional de dados, feita apenas
        para prestar o serviço que você pediu (LGPD, art. 33).
      </p>

      <H2>O que fica no seu aparelho</H2>
      <p>
        Para a leitura não se perder se a página fechar durante o pagamento, o pedido em andamento (incluindo a foto)
        fica guardado só no navegador do seu aparelho por até 24 horas e é apagado assim que a leitura completa é
        entregue. Também guardamos ali, durante a visita, suas respostas e o signo escolhido. Você pode apagar tudo
        limpando os dados do site no navegador.
      </p>

      <H2>Por quanto tempo guardamos</H2>
      <Ul>
        <li>Foto: não guardamos.</li>
        <li>Leitura: não guardamos depois de entregue.</li>
        <li>Registros de pagamento: pelo prazo exigido pela legislação fiscal e de defesa do consumidor.</li>
        <li>Registros técnicos da hospedagem: pelo prazo padrão do fornecedor.</li>
      </Ul>

      <H2>Seus direitos</H2>
      <p>
        Você pode pedir a confirmação de que tratamos seus dados, o acesso, a correção, a exclusão, a portabilidade e
        informações sobre compartilhamento, além de revogar o consentimento a qualquer momento (LGPD, art. 18). Escreva
        para contato@umsinal.com.br; respondemos em até 15 dias. Você também pode reclamar à Autoridade Nacional de
        Proteção de Dados (ANPD).
      </p>

      <H2>Menores de idade</H2>
      <p>O Um Sinal é destinado a maiores de 18 anos e não coleta dados de menores de propósito.</p>

      <H2>Mudanças</H2>
      <p>Podemos atualizar esta política. A data no topo indica a versão em vigor.</p>
    </LegalPage>
  );
}
