if (typeof AOS !== "undefined") {
  const initAos = () => {
    AOS.init({
      duration: 900,
      once: false,
      offset: 80,
    });
    AOS.refreshHard();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAos);
  } else {
    initAos();
  }
}

if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);

  if (document.querySelector("#titulo-inicial-branco")) {
    gsap.to("#titulo-inicial-branco", {
      scale: 2,
      opacity: 0,
      ease: "none",

      scrollTrigger: {
        trigger: "#caixa-texto-titulo-header",
        start: "top top",
        end: "+=1000",
        scrub: 1,
        pin: true,
      },
    });
  }
}

var fotos = [
    "imagensC/img1.png",
    "imagensC/img2.png",
    "imagensC/img3.png",
    "imagensC/img4.png"

];

var atual = 0;
const foto = document.getElementById("foto");
const botaoAvancar = document.getElementById("avancar");
const botaoVoltar = document.getElementById("voltar");

function mostrar() {
    if (!foto) return;
    foto.src = fotos[atual];
}

function avancar() {
    atual++;
    if (atual == fotos.length) {atual = 0;}
    mostrar();
}

function voltar() {
    atual--;
    if (atual < 0) {atual = fotos.length - 1;}
    mostrar();
}

if (botaoAvancar && botaoVoltar) {
    botaoAvancar.addEventListener("click", avancar);
    botaoVoltar.addEventListener("click", voltar);
}
mostrar();



class Produtos {
  constructor(id, nome, categoria, preco, imagem) {
    this.id = id;
    this.nome = nome;
    this.categoria = categoria;
    this.preco = preco;
    this.imagem = imagem;
  }
}

class Pessoas {
  constructor(id, nome, gmail, senha) {
    this.id = id;
    this.nome = nome;
    this.gmail = gmail;
    this.senha = senha;
  }
}

let pessoas;

class Gerenciador {
  constructor() {
    this.produtos = [];
    this.pessoas = [];
    this.proximoIdPessoa = 1;
    this.proximoIdProduto = 1;
  }

  adicionaProduto(nome, categoria, preco, imagem) {
    const novoProduto = new Produtos(
      this.proximoIdProduto,
      nome,
      categoria,
      preco,
      imagem,
    );

    this.produtos.push(novoProduto);
    this.proximoIdProduto++;
    this.exibir();

    localStorage.setItem("produtos", JSON.stringify(this.produtos));
  }

  

  exibir() {
      const categorias = {
          "Camisetas": "lista-camisetas",
          "Calças": "lista-calcas",
          "Blusas": "lista-blusas",
          "Moletons": "lista-moletons",
          "Jaquetas": "lista-jaquetas"
      };

      Object.values(categorias).forEach((id) => {
          const elemento = document.getElementById(id);

          if (elemento) {
              elemento.innerHTML = "";
          }
      });

      for (let i = 0; i < this.produtos.length; i++) {
          const produto = this.produtos[i];

          const categoria = categorias[produto.categoria];
          const lista = document.getElementById(categoria);

          if (!lista) continue;

          lista.innerHTML += `
              <div class="caixa-produto" data-preco="${produto.valor}">

                  <div>
                      <img src="${produto.imagem}" alt="${produto.nome_produto}"  class="fotos">
                  </div>

                  <div class="caixa-nome-preço">
                      <h4 class="nome-produto">
                          ${produto.nome_produto}
                      </h4>

                      <h4 class="preco-produto">
                          R$ ${Number(produto.valor).toFixed(2)}
                      </h4>
                  </div>

                  <p class="texto-informativo">
                      ${produto.categoria}
                  </p>

                  <div class="botoes-compra">

                    <button class="btn-adicionar" data-id="${produto.id_produto}">
                        Adicionar ao carrinho
                    </button>

                    <button class="btn-comprar-agora" data-id="${produto.id_produto}">
                        Comprar agora
                    </button>

                </div>

              </div>
          `;
      }
  }


}

const objetoGerenciador = new Gerenciador();
const listaProdutos = document.getElementById("produtos");


async function carregarProdutos() {
    try {
        const resposta = await fetch("/api/produtos");
        const produtos = await resposta.json();
        objetoGerenciador.produtos = produtos;
        objetoGerenciador.exibir();

    } catch (erro) {
        console.error("Erro ao carregar produtos:", erro);
    }
}

carregarProdutos();

async function carregarMensagens() {
    const lista = document.getElementById("listaMensagens");

    if (!lista) return;

    try {
        const resposta = await fetch("/api/contatos");

        if (!resposta.ok) {
            throw new Error("Erro ao buscar mensagens.");
        }

        const contatos = await resposta.json();

        lista.innerHTML = "";

        if (contatos.length === 0) {
            lista.textContent = "Nenhuma mensagem recebida.";
            return;
        }

        contatos.forEach((contato) => {
            const caixa = document.createElement("div");
            caixa.className = "caixa-mensagem";

            const nome = document.createElement("h3");
            nome.textContent = contato.nome;

            const email = document.createElement("p");
            email.textContent = "E-mail: " + contato.email;

            const assunto = document.createElement("p");
            assunto.textContent = "Assunto: " + contato.assunto;

            const mensagem = document.createElement("p");
            mensagem.textContent = "Mensagem: " + contato.mensagem;

            caixa.appendChild(nome);
            caixa.appendChild(email);
            caixa.appendChild(assunto);
            caixa.appendChild(mensagem);

            lista.appendChild(caixa);
        });

    } catch (erro) {
        console.error(erro);
        lista.textContent = "Erro ao carregar mensagens.";
    }
}


const formProdutos = document.getElementById("formProdutos");

if (formProdutos) {
  formProdutos.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nomeProduto = document.getElementById("nome").value;
    const categoriaProduto = document.getElementById("categoria").value;
    const precoProduto = document.getElementById("preco").value;
    const arquivoImagem = document.getElementById("imagem").files[0];

    if (!arquivoImagem) {
      alert("Escolha uma imagem para o produto!");
      return;
    }
    const dados = new FormData();
    dados.append("nome", nomeProduto);
    dados.append("categoria", categoriaProduto);
    dados.append("preco", precoProduto);
    dados.append("imagem", arquivoImagem);
    try {
      const resposta = await fetch("/api/cadastrarProduto", {
        method: "POST",
        body: dados,
      });
      const resultado = await resposta.json();
      if (!resposta.ok) {
        throw new Error(resultado.erro || "Erro ao cadastrar produto.");
      }
      alert("Produto cadastrado com sucesso!");
      formProdutos.reset();
    } catch (erro) {
      alert(erro.message);
    }
  });
}

const caixaLogin = document.getElementById("caixa-login");
const painelAdm = document.getElementById("PainelAdmin");

if (caixaLogin && painelAdm) {
  caixaLogin.addEventListener("submit", (e) => {
    e.preventDefault();

    caixaLogin.style.display = "none";
    painelAdm.style.display = "block";
  });
}


const botaoMenu = document.querySelector(".menu-mobile");
const menuMobile = document.querySelector(".links-navbar");

if (botaoMenu && menuMobile) {
    botaoMenu.addEventListener("click", () => {
        menuMobile.classList.toggle("ativo");
    });
}


//isaque
const botaoSair = document.getElementById("botaoSair");

if (botaoSair) {
  botaoSair.addEventListener("click", async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      location.href = "index.html";
    }
  });
}

//isaque
async function verificarLogin() {
  if (window.location.pathname !== "/painel.html") {
    return;
  }

  const resposta = await fetch("/api/auth/logado");

  if (!resposta.ok) {
    alert("Você precisa fazer login para acessar o painel!");
    window.location.href = "/login.html";
  }
}

const botaoGraficos = document.getElementById("botaoGraficos");
const graficos = document.getElementById("graficos");

if (botaoGraficos && graficos) {
    botaoGraficos.addEventListener("click", () => {
        graficos.src = "/api/graficos?atualizar=" + Date.now();
    });
}

const botaoPdf = document.getElementById("botaoPdf");
if (botaoPdf) {
    botaoPdf.addEventListener("click", () => {
        window.location.href = "/api/pdf";
    });
}

async function mostrarQuantidadeProdutos() {
  const elemento = document.getElementById("quantidadeProdutos");

  if (!elemento) return;

  try {
    const resposta = await fetch("/api/quantidadeProdutos");

    if (!resposta.ok) {
      throw new Error("Erro ao buscar quantidade de produtos.");
    }

    const dados = await resposta.json();

    elemento.textContent = dados.quantidade;
  } catch (erro) {
    console.error(erro);
    elemento.textContent = "Erro ao carregar";
  }
}
async function iniciarPainel() {
  if (window.location.pathname === "/painel.html") {
    await verificarLogin();

    if (window.location.pathname === "/painel.html") {
      await mostrarQuantidadeProdutos();
      await carregarMensagens();
    }
  }
}

iniciarPainel();


const formContato = document.getElementById("form-contato");

if (formContato) {
    formContato.addEventListener("submit", async (e) => {
        e.preventDefault();

        const nomeContato = document.getElementById("nomeContato").value;
        const emailContato = document.getElementById("emailContato").value;
        const assuntoContato = document.getElementById("assuntoContato").value;
        const mensagemContato = document.getElementById("mensagemContato").value;

        const dados = {
            nome: nomeContato,
            email: emailContato,
            assunto: assuntoContato,
            mensagem: mensagemContato
        };

        try {
            const resposta = await fetch("/contato", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dados)
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                throw new Error(resultado.erro);
            }

            alert(resultado.mensagem);
            formContato.reset();

        } catch (erro) {
            console.log(erro);
            alert(erro.message);
        }
    });
}



const botoesFiltro = document.querySelectorAll(".filtro");
const secoesCategoria = document.querySelectorAll(".secao-categoria");

botoesFiltro.forEach((botao) => {

    botao.addEventListener("click", () => {

        const categoria = botao.dataset.categoria;

        botoesFiltro.forEach((item) => {
            item.classList.remove("ativo");
        });

        botao.classList.add("ativo");

        secoesCategoria.forEach((secao) => {

            if (categoria === "todos" || secao.id === categoria) {
                secao.style.display = "block";
            } else {
                secao.style.display = "none";
            }

        });

    });

});


async function adicionarCarrinho(id, comprarAgora = false) {
    try {
        const resposta = await fetch("/api/carrinho/adicionar", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                id_produto: id
            })
        });

        const resultado = await resposta.json();

        if (resposta.status === 401) {
            alert("Faça login para adicionar produtos ao carrinho.");
            window.location.href = "loginUsuarios.html";
            return;
        }

        if (!resposta.ok) {
            throw new Error(resultado.erro);
        }

        if (comprarAgora) {
            window.location.href = "carrinho.html";
        } else {
            alert("Produto adicionado ao carrinho!");
        }

    } catch (erro) {
        console.log(erro);
        alert("Erro ao adicionar produto.");
    }
}



document.addEventListener("click", (e) => {

    const botaoAdicionar = e.target.closest(".btn-adicionar");
    const botaoComprar = e.target.closest(".btn-comprar-agora");

    if (botaoAdicionar) {
        const id = Number(botaoAdicionar.dataset.id);
        adicionarCarrinho(id);
    }

    if (botaoComprar) {
        const id = Number(botaoComprar.dataset.id);
        adicionarCarrinho(id, true);
    }

});
