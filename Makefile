# Caminhos principais
RUST_SRC=collect_fingerprint-rs
CPP_SRC=collect_fingerprint-cpp
PUBLIC=public/fingerprints
RUST_OUT=../$(PUBLIC)/rust_pkg
CPP_OUT=$(PUBLIC)/cpp_bm_fp
SERVER=src/server.js
DATA=data

# Alvos principais
.PHONY: all build rust cpp run clean

all: clean clean_data build run

build: rust cpp

rust:
	@echo "🔨 Compilando Rust para WebAssembly..."
	@wasm-pack build $(RUST_SRC) --target web --out-dir $(RUST_OUT)

cpp:
	@echo "🔨 Compilando C++ para WebAssembly..."
	@mkdir -p $(CPP_OUT)
	@emcc $(CPP_SRC)/benchmarks.cpp -o $(CPP_OUT)/benchmarks.js \
-s MODULARIZE=1 \
-s EXPORT_ES6=1 \
-s EXPORT_NAME="BenchmarkModule" \
--bind \
-std=c++17 \
-sENVIRONMENT=web \
-sALLOW_MEMORY_GROWTH=1 \
-sASSERTIONS=1 \
-sSAFE_HEAP=1

run:
	@echo "🚀 Iniciando o servidor..."
	@node $(SERVER)
	@mkdir -p $(DATA)

clean:
	@echo "🧹 Limpando arquivos gerados..."
	@rm -rf $(PUBLIC)

clean_data:
	@echo "📚 Limpando dados coletados..."
	@rm -rf $(DATA)
