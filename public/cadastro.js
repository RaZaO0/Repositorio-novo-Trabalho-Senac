
const formCadastro = document.getElementById("form-cadastro");

formCadastro.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nome = document.getElementById("nome").value.trim();
    const email = document.getElementById("email").value.trim();
    const senha = document.getElementById("senha").value;
    const confirma_senha = document.getElementById("confirme-senha").value;

    const dados = {
        nome: nome,
        email: email,
        senha: senha,
        confirma_senha: confirma_senha
    };

    try {
        const resposta = await fetch("/api/usuarios/cadastro", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(dados)
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.erro);
        }

        alert("cadastro realizado com sucesso!");
        formCadastro.reset();
        window.location.href = "index.html";

    } catch (erro) {
        alert(erro.message);
    }
});
