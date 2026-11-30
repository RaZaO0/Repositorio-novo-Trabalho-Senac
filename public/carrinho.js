async function carregarCarrinho() {
    try {
        const resposta = await fetch("/api/carrinho");

        if (resposta.status === 401) {
            window.location.href = "loginUsuarios.html";
            return;
        }

        const itens = await resposta.json();

        if (!resposta.ok) {
            throw new Error(itens.erro);
        }

        const lista = document.getElementById("lista-carrinho");

        let total = 0;

        lista.innerHTML = "";

        if (itens.length === 0) {
            lista.innerHTML = "<p>Seu carrinho está vazio.</p>";
        }

        itens.forEach(item => {
            total += Number(item.valor);

            lista.innerHTML += `
                <div>
                    <img src="${item.imagem}" width="100">

                    <h3>${item.nome_produto}</h3>

                    <p>R$ ${Number(item.valor).toFixed(2)}</p>

                    <button class="btn-remover" data-id="${item.id_item}">
                        Remover
                    </button>
                </div>
            `;
        });

        document.getElementById("total").textContent =
            total.toLocaleString("pt-br", {
                style: "currency",
                currency: "BRL"
            });

    } catch (erro) {
        console.error("Erro ao carregar carrinho:", erro);
    }
}

async function removerProduto(id) {
    await fetch("/api/carrinho/remover", {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            id_item: id
        })
    });

    carregarCarrinho();
}


document.getElementById("lista-carrinho").addEventListener("click", (e) => {
    const botao = e.target.closest(".btn-remover");

    if (botao) {
        const id = Number(botao.dataset.id);
        removerProduto(id);
    }
});

carregarCarrinho(); 