import express from "express";
import mysql from "mysql2/promise";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import "dotenv/config";
import multer from "multer";
import path from "path";
// preciso utilizar 'npm install multer', ele salva
 
const app = express();

app.set("trust proxy", 1);
const armazenamento = multer.diskStorage({
    destination: "public/uploads/",

    filename: (req, file, callback) => {
        const extensao = path.extname(file.originalname);
        const nomeArquivo = Date.now() + extensao;

        callback(null, nomeArquivo);
    }
});

const upload = multer({ storage: armazenamento });
 
app.use(express.json());
app.use(cookieParser());
 
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            scriptSrc: [
                "'self'",
                "https://cdn.jsdelivr.net",
                "https://unpkg.com"
            ]
        }
    }
}));
 
 
const configBanco = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    port: Number(process.env.DB_PORT),
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        ca: process.env.DB_SSL_CA
    }
});

//IMPORTANTE   'ALTER TABLE Produtos ADD imagem VARCHAR(255);'   preciso utilizar isso no banco de dados
 
 
//verificar tudo a baixo ate o próximo  //
const TEMPO_SESSAO = 15;
const PORT = process.env.PORT || 3000;
 
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Faltou criar o segredo JWT")
}
 
 
const opcoesCookies = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: TEMPO_SESSAO * 60 * 1000
};
 
function login (res, usuario) {
    const token = jwt.sign(
        { sub: String(usuario.id_usuario)},
        process.env.JWT_SECRET,
        { expiresIn: `${TEMPO_SESSAO}m`}
    )  
    res.cookie("acess_token", token, opcoesCookies)
}
//
 
 
 
app.post("/cadastro", async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const senha = typeof req.body?.senha === "string" ? req.body.senha.trim() : "";
    const confirmarSenha = typeof req.body?.confirma_senha === "string" ? req.body.confirma_senha.trim() : "";
 
    if (senha !== confirmarSenha) {
        return res.status(400).json({ erro: "As senhas nao coincidem"})
    }
 
    if (email.length > 80) {
        return res.status(400).json({ erro: "Email inválido"})
    }
 
    if (senha.length < 8 || senha.length > 72) {
        return res.status(400).json({erro: "A senha deve ter entre 8 e 72 caracteres"})
    }
 
    const verificaEmail = await buscarEmail(email)
    if (verificaEmail) {
        return res.status(409).json({ erro: "Não foi possível cadastrar."})
    }
 
    const senhaHash = await bcrypt.hash(senha, 10)
    const usuarioNovo = await criarUsuario(email, senhaHash)
    res.status(201).json({usuarioNovo})
})


app.post("/api/usuarios/cadastro", async (req, res) => {
    try {
        const nome = typeof req.body?.nome === "string" ? req.body.nome.trim() : "";
        const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
        const senha = typeof req.body?.senha === "string" ? req.body.senha : "";
        const confirmarSenha = typeof req.body?.confirma_senha === "string" ? req.body.confirma_senha : "";

        if (!nome || !email || !senha || !confirmarSenha) {
            return res.status(400).json({ erro: "preencha todos os campos." });
        }
        if (senha !== confirmarSenha) {
            return res.status(400).json({ erro: "as senhas não coincidem." });
        }
        if (nome.length > 100 || email.length > 100) {
            return res.status(400).json({ erro: "nome ou e-mail inválido." });
        }
        if (senha.length < 8 || senha.length > 72) {
            return res.status(400).json({ erro: "a senha deve ter entre 8 e 72 caracteres." });
        }

        const verificaEmail = await buscarEmailCliente(email);

        if (verificaEmail) {
            return res.status(409).json({ erro: "este e-mail já está cadastrado." });
        }
        const senhaHash = await bcrypt.hash(senha, 10);
        const usuarioNovo = await criarUsuarioCliente(nome, email, senhaHash);

        res.status(201).json({
            mensagem: "cadastro realizado com sucesso!",
            usuarioNovo
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: "erro ao realizar cadastro." });
    }
});


async function criarUsuarioCliente(nome, email, senhaHash) {
    const [resultado] = await configBanco.execute(
        "insert into usuarios (nome, email, senha) values (?, ?, ?)",
        [nome, email, senhaHash]
    );

    return {
        id_usuario: resultado.insertId,
        nome: nome,
        email: email
    };
}

async function buscarEmailCliente(email) {
    const [dadosEmail] = await configBanco.execute(
        "select * from usuarios where email = ?",
        [email]
    );

    return dadosEmail[0];
}
 
const limiteLogin = rateLimit({
    windowMs: 900000,
    limit: 5,
    message: { error: "Tentativas excedidas. Aguarde 15 minutos."}
})

app.post("/api/usuarios/login", limiteLogin, async (req, res) => {
    try {
        const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
        const senha = typeof req.body?.senha === "string" ? req.body.senha : "";
        const usuarioNovo = await buscarEmailCliente(email);

        if (!usuarioNovo) {
            return res.status(401).json({ erro: "email ou senha inválidos." });
        }

        const senhaCorreta = await bcrypt.compare(senha, usuarioNovo.senha);

        if (!senhaCorreta) {
            return res.status(401).json({ erro: "email ou senha inválidos." });
        }

        const token = jwt.sign(
            { sub: String(usuarioNovo.id_usuario) },
            process.env.JWT_SECRET,
            { expiresIn: `${TEMPO_SESSAO}m` }
        );

        res.cookie("token_cliente", token, opcoesCookies);

        res.json({
            mensagem: "login realizado com sucesso!",
            usuario: {
                id: usuarioNovo.id_usuario,
                nome: usuarioNovo.nome,
                email: usuarioNovo.email
            }
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: "erro ao realizar login." });
    }
});
 
app.post("/api/auth/login", limiteLogin, async (req, res) => {
    try {
        const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
        const senha = typeof req.body?.senha === "string" ? req.body.senha : "";
 
        const usuarioNovo = await buscarEmail(email);
        
 
        if(!usuarioNovo) {
            return res.status(401).json({erro: "Email ou senha inválidos."})
        }
 
        const senhaCorreta = await bcrypt.compare(senha,usuarioNovo.senha);
 
        if(!senhaCorreta) {
            return res.status(401).json({error: "Email ou senha inválidos."})
        }
 
        login(res, usuarioNovo)
        res.json({usuarioNovo: {id: usuarioNovo.id_usuario, email: usuarioNovo.email}})
    }catch(erro) {
        console.error(erro);
        res.status(500).json({erro: "Erro no login."})
    }
})


app.post("/contato", async (req, res) => {
    try {
        const { nome, email, assunto, mensagem } = req.body;

        if (!nome || !email || !assunto || !mensagem) {
            return res.status(400).json({
                erro: "Preencha todos os campos."
            });
        }

        await configBanco.execute(
            "INSERT INTO contato (nome, email, assunto, mensagem) VALUES (?, ?, ?, ?)",
            [nome, email, assunto, mensagem]
        );

        res.status(201).json({
            mensagem: "Mensagem enviada com sucesso!"
        });

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            erro: "Erro ao enviar mensagem."
        });
    }
});

app.get("/api/contatos", requerLogin, async (req, res) => {
    try {
        const [contatos] = await configBanco.execute(
            "select * from contato order by id_contato desc"
        );

        res.json(contatos);

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            erro: "Erro ao buscar mensagens."
        });
    }
});
 
 
//isaque
function requerLogin (req, res, next) {
    const token = req.cookies.acess_token;
    if (!token) {
        return res.status(401).json({error: "Faça login para continuar"})
    }
    try {
        const valor = jwt.verify(token, process.env.JWT_SECRET);
        req.idUsuario = Number(valor.sub);
        next();
    } catch {
        res.status(401).json({ error: "Sessão expirada ou inválida."})
    }
}




function requerLoginCliente(req, res, next) {
    const token = req.cookies.token_cliente;

    if (!token) {
        return res.status(401).json({
            erro: "Faça login para continuar."
        });
    }

    try {
        const valor = jwt.verify(token, process.env.JWT_SECRET);

        req.idUsuario = Number(valor.sub);

        next();

    } catch (erro) {
        return res.status(401).json({
            erro: "Sessão expirada ou inválida."
        });
    }
}


app.get("/api/carrinho", requerLoginCliente, async (req, res) => {
    try {
        const [itens] = await configBanco.execute(
            `SELECT ic.id_item, p.nome_produto, p.valor,
            ic.quantidade, p.imagem
            FROM carrinho c
            INNER JOIN itens_carrinho ic
            ON c.id_carrinho = ic.id_carrinho
            INNER JOIN Produtos p
            ON ic.id_produto = p.id_produto
            WHERE c.id_usuario = ?`,
            [req.idUsuario]
        );

        res.json(itens);

    } catch (erro) {
        console.log(erro);
        res.status(500).json({ erro: "Erro ao carregar carrinho." });
    }
});



app.post("/api/carrinho/adicionar", requerLoginCliente, async (req, res) => {
    try {
        const idProduto = Number(req.body.id_produto);

        if (!Number.isInteger(idProduto) || idProduto <= 0) {
            return res.status(400).json({
                erro: "Produto inválido."
            });
        }

        const [produto] = await configBanco.execute(
            "SELECT id_produto FROM Produtos WHERE id_produto = ?",
            [idProduto]
        );

        if (produto.length === 0) {
            return res.status(404).json({
                erro: "Produto não encontrado."
            });
        }

        let [carrinhos] = await configBanco.execute(
            "SELECT id_carrinho FROM carrinho WHERE id_usuario = ? LIMIT 1",
            [req.idUsuario]
        );

        let idCarrinho;

        if (carrinhos.length === 0) {
            const [novoCarrinho] = await configBanco.execute(
                "INSERT INTO carrinho (id_usuario) VALUES (?)",
                [req.idUsuario]
            );

            idCarrinho = novoCarrinho.insertId;

        } else {
            idCarrinho = carrinhos[0].id_carrinho;
        }

        const [item] = await configBanco.execute(
            `SELECT id_item, quantidade
             FROM itens_carrinho
             WHERE id_carrinho = ? AND id_produto = ?`,
            [idCarrinho, idProduto]
        );

        if (item.length > 0) {
            await configBanco.execute(
                "UPDATE itens_carrinho SET quantidade = quantidade + 1 WHERE id_item = ?",
                [item[0].id_item]
            );

        } else {
            await configBanco.execute(
                `INSERT INTO itens_carrinho
                (id_carrinho, id_produto, quantidade)
                VALUES (?, ?, 1)`,
                [idCarrinho, idProduto]
            );
        }

        res.json({
            mensagem: "Produto adicionado ao carrinho!"
        });

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            erro: "Erro ao adicionar produto."
        });
    }
});

app.delete("/api/carrinho/remover", requerLoginCliente, async (req, res) => {
    try {
        await configBanco.execute(
            `DELETE ic FROM itens_carrinho ic
            INNER JOIN carrinho c
            ON ic.id_carrinho = c.id_carrinho
            WHERE ic.id_item = ? AND c.id_usuario = ?`,
            [req.body.id_item, req.idUsuario]
        );

        res.json({ mensagem: "Produto removido!" });

    } catch (erro) {
        console.log(erro);
        res.status(500).json({ erro: "Erro ao remover produto." });
    }
});
 
 
app.get("/api/auth/logado", requerLogin, async (req, res) => {
    try {
        const usuario = await buscarUsuarioID(req.idUsuario);
        if(!usuario) {
            return res.status(401).json({ error: "Usuario nao encontrado"})
        }
        res.json({id: usuario.id_usuario, email: usuario.email})
 
    } catch (erro) {
        console.error(erro);
        res.status(500).json({
        error: "Erro ao verificar sessão."
   
    })};
});
 
 
// isaque
app.post("/api/auth/logout", (req,res) => {
    res.clearCookie("acess_token", opcoesCookies);
    res.json ({ message: "Logout efetuado."})
})
 
// verificar tabela no banco de dados
app.post("/api/cadastrarProduto", requerLogin, upload.single("imagem"), async (req, res) => {
    const { nome, categoria, preco } = req.body;
 
    const imagem = req.file ? "/uploads/" + req.file.filename : null;
 
    const [resultado] = await configBanco.execute(
        "INSERT INTO Produtos (nome_produto, categoria, valor, imagem) VALUES (?, ?, ?, ?)",
        [nome, categoria, preco, imagem]
    );
 
    res.status(201).json({ mensagem: "Produto cadastrado!", id: resultado.insertId });
});
 
 
app.get("/api/quantidadeProdutos", requerLogin, async (req, res) => {
    try {
        const [resultado] = await configBanco.execute(
            "SELECT COUNT(*) AS quantidade FROM Produtos"
        );
 
        res.json({
            quantidade: resultado[0].quantidade
        });
 
    } catch (erro) {
        res.status(500).json({
            erro: "Erro ao contar produtos."
        });
    }
});
 
 
app.get("/api/produtos", async (req, res) => {
    try {
        const [produtos] = await configBanco.execute(
        "SELECT id_produto, nome_produto, categoria, valor, imagem FROM Produtos"
        );
 
        res.json(produtos);
 
    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            erro: "Erro ao buscar produtos."
        });
    }
});
 
 
async function criarUsuario(email, senhaHash) {
    const [resultado] = await configBanco.execute(
        "INSERT INTO cadastro (email, senha) VALUES (?, ?)",
        [email, senhaHash]
    );
 
    return {
        id_usuario: resultado.insertId,
        email: email
    };
}
 
// preciso verificar a tabela no banco de dados para ver se bate
async function iniciar( ) {
    try {
        const [usuario] = await configBanco.execute("SELECT id_usuario FROM cadastro WHERE email = ?", [process.env.ADMIN_EMAIL])
        if (usuario.length === 0) {
            const senhaHash = await bcrypt.hash(process.env.ADMIN_SENHA, 10)
            await configBanco.execute ("INSERT INTO cadastro (email, senha) VALUES (?,?) ", [process.env.ADMIN_EMAIL, senhaHash]);
            console.log("Admin criado")
        }
        } catch (erro) {
            console.log("Não foi possível conectar com o banco de dados", erro.message)
    }
}
 
async function buscarEmail(email) {
    const [dadosEmail] = await configBanco.execute(
        "SELECT * FROM cadastro WHERE email = ?",
        [email]
    );
 
    return dadosEmail[0]
}
 
async function buscarUsuarioID(idUsuario) {
    const [resultado] = await configBanco.execute(
        "SELECT id_usuario, email FROM cadastro WHERE id_usuario = ?",
       [idUsuario]
    );
   
    return resultado[0];
}
 
 
 
app.get("/painel.html", requerLogin, (req, res) => {
    res.sendFile(process.cwd() + "/public/painel.html");
});

app.get("/api/graficos", requerLogin, async (req, res) => {
    try {
        const [produtos] = await configBanco.execute("SELECT nome_produto, categoria, valor FROM Produtos");
        const resposta = await fetch(`${process.env.PYTHON_API_URL}/graficos`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ produtos })
        })

        if (!resposta.ok) {
            throw new Error("O python nao conseguiu gerar graficos")
        }

        const imagem = Buffer.from(await resposta.arrayBuffer())
        res.setHeader("Content-Type", "image/png")
        res.setHeader("Content-Disposition", "inline; filename=graficos.png")
        res.send(imagem)
    } catch (erro) {
        console.log(erro)
        res.status(500).json({ erro: "Erro de comunicação com o Python" })
    }
})

app.get("/api/pdf", requerLogin, async (req, res) => {
    try {
        const [produtos] = await configBanco.execute("SELECT nome_produto, categoria, valor FROM Produtos");
        const resposta = await fetch(`${process.env.PYTHON_API_URL}/pdf`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ produtos })
        });

        if (!resposta.ok) {
            throw new Error("O Python não conseguiu gerar o PDF");
        }

        const pdfBuffer = Buffer.from(await resposta.arrayBuffer());
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", "attachment; filename=relatorio_produtos.pdf");
        res.send(pdfBuffer);
    } catch (erro) {
        console.log(erro);
        res.status(500).json({ erro: "Erro de comunicação com o Python para gerar o PDF" });
    }
});


async function criarTabelas() {
    await configBanco.execute(`
        CREATE TABLE IF NOT EXISTS cadastro (
            id_usuario INT PRIMARY KEY AUTO_INCREMENT,
            email VARCHAR(80) NOT NULL UNIQUE,
            senha VARCHAR(255) NOT NULL
        )
    `);

    await configBanco.execute(`
        CREATE TABLE IF NOT EXISTS usuarios (
            id_usuario INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            email VARCHAR(100) NOT NULL UNIQUE,
            senha VARCHAR(255) NOT NULL
        )
    `);

    await configBanco.execute(`
        CREATE TABLE IF NOT EXISTS contato (
            id_contato INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            email VARCHAR(100) NOT NULL,
            assunto VARCHAR(150) NOT NULL,
            mensagem TEXT NOT NULL
        )
    `);

    await configBanco.execute(`
        CREATE TABLE IF NOT EXISTS Produtos (
            id_produto INT PRIMARY KEY AUTO_INCREMENT,
            nome_produto VARCHAR(100) NOT NULL,
            categoria VARCHAR(100) NOT NULL,
            valor DECIMAL(10,2) NOT NULL,
            imagem VARCHAR(255)
        )
    `);

    await configBanco.execute(`
        CREATE TABLE IF NOT EXISTS carrinho (
            id_carrinho INT AUTO_INCREMENT PRIMARY KEY,
            id_usuario INT NOT NULL,
            data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
        )
    `);

    await configBanco.execute(`
        CREATE TABLE IF NOT EXISTS itens_carrinho (
            id_item INT AUTO_INCREMENT PRIMARY KEY,
            id_carrinho INT NOT NULL,
            id_produto INT NOT NULL,
            quantidade INT DEFAULT 1,
            FOREIGN KEY (id_carrinho) REFERENCES carrinho(id_carrinho),
            FOREIGN KEY (id_produto) REFERENCES Produtos(id_produto)
        )
    `);

    console.log("Tabelas verificadas e criadas!");
}

 
app.use(express.static("public"));
 
async function iniciarServidor() {
    await criarTabelas();
    await iniciar();

    app.listen(PORT, () => {
        console.log("Servidor rodando");
    });
}

iniciarServidor();