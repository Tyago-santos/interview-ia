#!/usr/bin/env python3
"""Valida conexão Pinecone e cria índice se necessário."""

import os
import sys

# Carrega .env local
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from pinecone import Pinecone

INDEX_NAME = "interviewai-resumes"
EXPECTED_DIMENSION = 768
EXPECTED_METRIC = "cosine"


def main():
    api_key = os.getenv("PINECONE_API_KEY")
    host = os.getenv("PINECONE_HOST")

    if not api_key:
        print("❌ PINECONE_API_KEY não definido no .env")
        sys.exit(1)
    if not host:
        print("❌ PINECONE_HOST não definido no .env")
        sys.exit(1)

    print(f"🔗 Conectando ao Pinecone... host={host}")
    pc = Pinecone(api_key=api_key)

    # Lista índices
    indexes = pc.list_indexes()
    names = [idx.name for idx in indexes.indexes]
    print(f"📋 Índices existentes: {names or 'nenhum'}")

    if INDEX_NAME in names:
        desc = pc.describe_index(INDEX_NAME)
        print(f"✅ Índice '{INDEX_NAME}' já existe:")
        print(f"   - Dimension: {desc.dimension}")
        print(f"   - Metric: {desc.metric}")
        print(f"   - Status: {desc.status.ready}")
        print(f"   - Host: {desc.host}")

        if desc.dimension != EXPECTED_DIMENSION:
            print(f"⚠️  Dimension mismatch! Esperado {EXPECTED_DIMENSION}, tem {desc.dimension}")
        if desc.metric != EXPECTED_METRIC:
            print(f"⚠️  Metric mismatch! Esperado {EXPECTED_METRIC}, tem {desc.metric}")
        if not desc.status.ready:
            print("⏳ Índice não está pronto. Aguarde alguns minutos.")
        return

    # Criar índice
    print(f"🔨 Criando índice '{INDEX_NAME}' (dimension={EXPECTED_DIMENSION}, metric={EXPECTED_METRIC})...")
    try:
        pc.create_index(
            name=INDEX_NAME,
            dimension=EXPECTED_DIMENSION,
            metric=EXPECTED_METRIC,
            spec={"serverless": {"cloud": "aws", "region": "us-east-1"}},
        )
        print("✅ Índice criado com sucesso! Aguarde ficar pronto (1-2 min).")
    except Exception as e:
        print(f"❌ Erro ao criar índice: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()