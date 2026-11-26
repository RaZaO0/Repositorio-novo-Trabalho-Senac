from flask import Flask, request, send_file, jsonify
from io import BytesIO
from collections import Counter
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

app = Flask(__name__)
 
@app.post("/graficos")
def gerar_graficos():
    dados = request.get_json(silent=True) or {}
    produtos = dados.get("produtos", [])

    if not produtos:
        return jsonify({"erro": "Não existem dados suficientes para gerar gráficos"}), 400

    nome_produto = Counter(
        item.get("nome_produto", "Não informado") for item in produtos
    )
    categorias = Counter(
        item.get("categoria", "Não informado") for item in produtos
    )
    valor = Counter(
        item.get("valor", "nao informado") for item in produtos
    )

    #------------------01------------------
    fig, axs = plt.subplots(1, 3, figsize=(18, 5))
    axs[0].bar(nome_produto.keys(), nome_produto.values())
    axs[0].set_title("Produtos")
    axs[0].set_ylabel("Quantidade")
    axs[0].tick_params(axis="x", rotation=30)

    #----------------02---------------------
    axs[1].bar(categorias.keys(), categorias.values())
    axs[1].set_title("Categorias")
    axs[1].set_ylabel("Quantidade")
    axs[1].tick_params(axis="x", rotation=30)

    #----------------03--------------------
    axs[2].bar(valor.keys(), valor.values())
    axs[2].set_title("valor")
    axs[2].set_ylabel("Quantidade")
    axs[2].tick_params(axis="x", rotation=30)
 

    fig.tight_layout()
    buffer = BytesIO()
    fig.savefig(buffer, format="png", dpi=150)
    plt.close(fig)
    buffer.seek(0)

    return send_file(
        buffer,
        mimetype="image/png",
        as_attachment=False,
        download_name="graficos.png"
    )


@app.post("/pdf")
def gerar_pdf():
    dados = request.get_json(silent=True) or {}
    produtos = dados.get("produtos", [])

    if not produtos:
        return jsonify({"erro": "Não existem dados suficientes para gerar o PDF"}), 400

    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4))
    elementos = []
    estilos = getSampleStyleSheet()


    elementos.append(Paragraph("Relatório de Produtos", estilos["Title"]))
    elementos.append(Spacer(1, 15))


    dados_tabela = [["Nome do Produto", "Categoria", "Valor"]]
    for item in produtos:
        dados_tabela.append([
            str(item.get("nome_produto", "Não informado")),
            str(item.get("categoria", "Não informado")),
            str(item.get("valor", "Não informado"))
        ])

    tabela = Table(dados_tabela, colWidths=[300, 250, 150])
    tabela.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1f2937")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#ffffff")),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
        ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#ffffff")),
        ("GRID", (0, 0), (-1, -1), 1, colors.black),
    ]))

    elementos.append(tabela)
    doc.build(elementos)
    buffer.seek(0)

    return send_file(
        buffer,
        mimetype="application/pdf",
        as_attachment=True,
        download_name="relatorio_produtos.pdf"
    )

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5001, debug=True)