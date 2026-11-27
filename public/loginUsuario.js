
const formLogin = document.getElementById("login-usuario");

formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const senha = document.getElementById("senha").value;

    const dados = {
        email: email,
        senha: senha
    };

    try {
        const resposta = await fetch("/api/usuarios/login", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(dados)
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.erro);
        }

        alert("login realizado com sucesso!");
        window.location.href = "index.html";

    } catch (erro) {
        alert(erro.message);
    }
});
