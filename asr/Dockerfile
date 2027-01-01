FROM rust:1-bookworm AS build

RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates clang \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /tinyasr
RUN git clone --depth 1 --filter=blob:none --sparse https://github.com/dkaraush/tinyasr.git /tinyasr \
  && git -C /tinyasr sparse-checkout set include src \
  && cargo build --release --features c-api

COPY cli.c /src/cli.c
RUN cc -O2 -I/tinyasr/include /src/cli.c /tinyasr/target/release/libtinyasr.a -ldl -lpthread -lm -o /src/posr-asr

FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl ffmpeg gzip espeak-ng \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json /app/package.json
RUN npm install --omit=dev
COPY server.js download-models.sh /app/
COPY --from=build /src/posr-asr /app/posr-asr
RUN chmod +x /app/download-models.sh /app/posr-asr \
  && /app/download-models.sh /models

ENV TINYASR_MODELS=/models
ENV TINYASR_CLI=/app/posr-asr
ENV ASR_PORT=3145
ENV ASR_HOST=0.0.0.0
EXPOSE 3145
CMD ["node", "server.js"]
